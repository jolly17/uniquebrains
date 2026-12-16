export type Answer = {
  id: string;
  public_author_id: string | null;
  content: string;
  is_anonymous: boolean;
  is_best_answer: boolean;
  created_at: string;
  vote_count: number;
  image_url?: string | null;
  // only there once the answer_replies migration has run
  parent_id?: string | null;
  profiles?: {
    id?: string;
    first_name?: string;
    last_name?: string;
    professional_title?: string | null;
    is_verified_professional?: boolean;
  } | null;
};
export type TreeNode = Answer & { children: TreeNode[] };

export type ReplySort = "top" | "newest" | "oldest";

const COMPARE: Record<ReplySort, (a: Answer, b: Answer) => number> = {
  top: (a, b) => b.vote_count - a.vote_count,
  newest: (a, b) => +new Date(b.created_at) - +new Date(a.created_at),
  oldest: (a, b) => +new Date(a.created_at) - +new Date(b.created_at),
};

// flat list in, tree out. without parent_id everything is a root, so it stays flat
export function buildTree(answers: Answer[], sort: ReplySort): TreeNode[] {
  const nodes = new Map(answers.map((a) => [a.id, { ...a, children: [] as TreeNode[] }]));
  const roots: TreeNode[] = [];
  for (const n of nodes.values()) {
    const parent = n.parent_id ? nodes.get(n.parent_id) : undefined;
    (parent ? parent.children : roots).push(n);
  }
  const order = (list: TreeNode[], top: boolean) => {
    // best answer first, then verified professionals
    const rank = (n: TreeNode) => +n.is_best_answer * 2 + +!!n.profiles?.is_verified_professional;
    list.sort((a, b) => (top ? rank(b) - rank(a) : 0) || COMPARE[sort](a, b));
    list.forEach((n) => order(n.children, false));
  };
  order(roots, true);
  return roots;
}

export const countAll = (n: TreeNode): number =>
  n.children.reduce((sum, c) => sum + 1 + countAll(c), 0);

export const reportLink = (url: string) =>
  `mailto:support@uniquebrains.org?subject=${encodeURIComponent("Report a community post")}&body=${encodeURIComponent(url)}`;
