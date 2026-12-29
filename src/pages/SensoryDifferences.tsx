import { ArticlePage, Note, TopicPicker, Toolbar } from "@/components/article";
import SenseDetail from "@/components/SenseDetail";
import { SENSE_GROUPS } from "@/data/sensoryDifferences";
import { CONTENT_PAGES } from "@/services/contentCommentService";
import { useTopicParam } from "@/lib/topicParam";

const SENSES = SENSE_GROUPS.flatMap((g) => g.topics);

export default function SensoryDifferences() {
  const [sense, setSense] = useTopicParam("sense", SENSES, "sight");

  return (
    <ArticlePage
      title="Sensory differences in neurodivergent individuals"
      intro="Neurodivergent people may experience sensory input differently than neurotypical individuals. This can manifest as hyposensitivity (under-responsiveness) or hypersensitivity (over-responsiveness) to sensory stimuli. Select a sense below to explore how these differences appear in daily life."
      path="/content/sensory-differences"
      commentsPage={CONTENT_PAGES.SENSORY_DIFFERENCES}
      commentsTitle="Share your sensory experience"
    >
      <Toolbar>
        {SENSE_GROUPS.map((g) => (
          <TopicPicker
            key={g.title}
            title={g.title}
            heading="h2"
            topics={g.topics}
            value={sense}
            onChange={setSense}
          />
        ))}
      </Toolbar>

      <SenseDetail sense={sense} />

      <Note title="Important note">
        Sensory processing differences exist on a spectrum, and every neurodivergent person's
        experience is unique. Some individuals may be hypersensitive to certain stimuli while
        hyposensitive to others. These differences are neurological variations, not behavioral
        choices. Understanding and accommodating sensory needs can significantly improve quality of
        life and reduce sensory overload or seeking behaviors. If you recognize these patterns in
        yourself or someone you care about, consider consulting with an occupational therapist who
        specializes in sensory processing.
      </Note>
    </ArticlePage>
  );
}
