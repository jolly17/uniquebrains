import {
  Block,
  Callout,
  Comparison,
  ComparisonCard,
  FeatureList,
  Pills,
} from "@/components/article";
import { Card } from "@/components/ui/card";
import { SENSE_DATA, SENSE_DEFINITIONS, type Sense } from "@/data/sensoryDifferences";

const SIDES = [
  { key: "hypo", title: "Hyposensitivity (under-responsive)", field: "bg-courses" },
  { key: "hyper", title: "Hypersensitivity (over-responsive)", field: "bg-benefits" },
] as const;

// one sense's definition and its two sides, shared by the article and the /content preview
export default function SenseDetail({ sense }: { sense: Sense }) {
  const definition = SENSE_DEFINITIONS[sense];
  return (
    <>
      {definition && (
        <Card variant="panel" asChild className="mb-8 px-6 py-4 text-[0.95em]">
          <p>
            <strong className="capitalize">{sense}:</strong> {definition}
          </p>
        </Card>
      )}
      <Comparison>
        {SIDES.map(({ key, ...card }) => {
          const side = SENSE_DATA[sense][key];
          return (
            <ComparisonCard key={key} subtitle={side.subtitle} {...card}>
              <Block title="Common experiences">
                <FeatureList items={side.characteristics} />
              </Block>
              <Block title="Real-world examples" divided>
                <Pills items={side.examples} />
              </Block>
              <Callout title="Helpful accommodations">
                <p>{side.accommodations}</p>
              </Callout>
            </ComparisonCard>
          );
        })}
      </Comparison>
    </>
  );
}
