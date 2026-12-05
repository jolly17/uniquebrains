import CourseCard, { type CourseSummary } from "@/components/CourseCard";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";

// whole cards only: 1 per view on phones, 2 on tablets, 3 on desktop
export default function CourseCarousel({ courses }: { courses: CourseSummary[] }) {
  return (
    <Carousel opts={{ align: "start", slidesToScroll: "auto" }} className="px-0">
      <CarouselContent className="-ml-6 py-2">
        {courses.map((c) => (
          <CarouselItem key={c.id} className="pl-6 md:basis-1/2 tablet:basis-1/3">
            <CourseCard course={c} />
          </CarouselItem>
        ))}
      </CarouselContent>
      {courses.length > 1 && (
        <div className="mt-4 flex justify-end gap-2">
          <CarouselPrevious aria-label="Scroll left" className="static size-10 translate-y-0" />
          <CarouselNext aria-label="Scroll right" className="static size-10 translate-y-0" />
        </div>
      )}
    </Carousel>
  );
}
