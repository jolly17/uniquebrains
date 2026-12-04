import Papa from "papaparse";
import * as XLSX from "xlsx";

import { getValidMilestoneIds } from "@/data/milestones";
import { geocodeAddress } from "@/lib/geocoding";
import { supabase } from "@/lib/supabase";

type Row = Record<string, string>;
export type UploadError = { row: number; name: string; address: string; error: string };

const list = (value?: string) =>
  value
    ? value
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

export async function bulkUploadResources(
  file: File,
  user: { id: string },
  onProgress?: (current: number, total: number) => void,
) {
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "admin") throw new Error("Unauthorized: Admin access required");

  const rows = await parseFile(file);
  const results = {
    total: rows.length,
    successful: 0,
    failed: 0,
    errors: [] as UploadError[],
    skipped: 0,
  };

  // geocoding rate limits itself, so this loop doesn't need to wait
  for (const [i, row] of rows.entries()) {
    onProgress?.(i + 1, rows.length);
    if (!row.name && !row.address) {
      results.skipped++;
      continue;
    }

    try {
      validateRow(row);
      const coords = await geocodeAddress({
        address: row.address,
        city: row.city,
        state: row.state,
        zipCode: row.zip_code,
        country: row.country,
      });
      if (!coords)
        throw new Error("Failed to geocode address. Please verify the address is correct.");

      const { error } = await supabase.from("care_resources").insert({
        milestone: row.milestone.toLowerCase().trim(),
        name: row.name.trim(),
        description: row.description?.trim() || null,
        address: row.address.trim(),
        city: row.city?.trim() || null,
        state: row.state?.trim() || null,
        zip_code: row.zip_code?.trim() || null,
        country: row.country.toUpperCase().trim(),
        coordinates: `POINT(${coords.lng} ${coords.lat})`,
        lat: coords.lat,
        lng: coords.lng,
        phone: row.phone?.trim() || null,
        email: row.email?.trim() || null,
        website: row.website?.trim() || null,
        experience_years: row.experience_years ? parseInt(row.experience_years) : null,
        tags: list(row.tags),
        condition: list(row.condition),
        rating: row.rating ? parseFloat(row.rating) : null,
        review_count: row.review_count ? parseInt(row.review_count) : 0,
        verified: ["true", "1", "TRUE", "True"].includes(String(row.verified)),
      });
      if (error) throw error;
      results.successful++;
    } catch (error) {
      results.failed++;
      results.errors.push({
        // +2 for the header row and zero indexing
        row: i + 2,
        name: row.name || "Unknown",
        address: row.address || "N/A",
        error: (error as Error).message,
      });
    }
  }
  return results;
}

function validateRow(row: Row) {
  const missing = ["milestone", "name", "address", "country"].filter((f) => !row[f]?.trim());
  if (missing.length) throw new Error(`Missing required fields: ${missing.join(", ")}`);

  const milestones = getValidMilestoneIds();
  if (!milestones.includes(row.milestone.toLowerCase().trim())) {
    throw new Error(
      `Invalid milestone: ${row.milestone}. Must be one of: ${milestones.join(", ")}`,
    );
  }
  if (row.email?.trim() && !/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(row.email)) {
    throw new Error(`Invalid email format: ${row.email}`);
  }
  if (row.website?.trim() && !/^https?:\/\//.test(row.website)) {
    throw new Error(`Invalid website URL (must start with http:// or https://): ${row.website}`);
  }
  if (row.experience_years) {
    const years = parseInt(row.experience_years);
    if (isNaN(years) || years < 0 || years > 100) {
      throw new Error(`Invalid experience_years: ${row.experience_years}. Must be 0-100.`);
    }
  }
  if (row.rating) {
    const rating = parseFloat(row.rating);
    if (isNaN(rating) || rating < 0 || rating > 5) {
      throw new Error(`Invalid rating: ${row.rating}. Must be 0.0-5.0.`);
    }
  }
  if (row.review_count) {
    const count = parseInt(row.review_count);
    if (isNaN(count) || count < 0) {
      throw new Error(`Invalid review_count: ${row.review_count}. Must be a positive integer.`);
    }
  }
  if (row.country.length !== 2) {
    throw new Error(
      `Invalid country code: ${row.country}. Must be 2-letter ISO code (e.g., US, IN, GB).`,
    );
  }
}

function parseFile(file: File) {
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (extension === "csv") return parseCSV(file);
  if (extension === "xlsx" || extension === "xls") return parseExcel(file);
  throw new Error("Unsupported file format. Please upload CSV or Excel (.xlsx, .xls) file.");
}

function parseCSV(file: File) {
  return new Promise<Row[]>((resolve, reject) => {
    Papa.parse<Row>(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header) => header.trim().toLowerCase(),
      complete: (results) => {
        if (results.errors.length) {
          reject(
            new Error(`CSV parsing errors: ${results.errors.map((e) => e.message).join(", ")}`),
          );
          return;
        }
        // rows starting with # are comments in the template
        resolve(
          results.data.filter((row) => {
            const first = Object.values(row)[0];
            return first && !first.toString().startsWith("#");
          }),
        );
      },
      error: (error) => reject(new Error(`Failed to parse CSV: ${error.message}`)),
    });
  });
}

async function parseExcel(file: File) {
  let data: ArrayBuffer;
  try {
    data = await file.arrayBuffer();
  } catch {
    throw new Error("Failed to read Excel file");
  }
  try {
    const workbook = XLSX.read(new Uint8Array(data), { type: "array" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet, {
      raw: false,
      defval: "",
    });
    return rows.map((row) =>
      Object.fromEntries(Object.entries(row).map(([k, v]) => [k.trim().toLowerCase(), v])),
    );
  } catch (error) {
    throw new Error(`Failed to parse Excel: ${(error as Error).message}`, { cause: error });
  }
}

export function generateErrorReport(errors: UploadError[]) {
  return Papa.unparse({
    fields: ["Row", "Name", "Address", "Error"],
    data: errors.map((e) => [e.row, e.name, e.address, e.error]),
  });
}
