import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export function PostPhoto({ src, alt }: { src: string; alt: string }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" className="h-auto max-w-full overflow-hidden rounded-2xl p-0">
          <img
            src={src}
            alt={alt}
            loading="lazy"
            className="aspect-4/3 w-80 max-w-full rounded-2xl border-2 border-edge bg-muted object-cover sm:w-88"
          />
          <span className="sr-only">, open larger</span>
        </Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="sm:max-w-4xl">
        <DialogTitle className="pr-8">{alt}</DialogTitle>
        <img src={src} alt={alt} loading="lazy" className="max-h-[80dvh] w-full object-contain" />
      </DialogContent>
    </Dialog>
  );
}
