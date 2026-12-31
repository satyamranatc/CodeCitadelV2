import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JoinToPost } from "@/components/class-forms";
import { Comments } from "@/components/comments";
import { PostCard } from "@/components/community";
import { commentsOf, onePost, openCommunity } from "@/server/community";
import { needsClass } from "@/server/once";
export const metadata: Metadata = { title: "Post" };
export default async function PostPage({ params }: PageProps<"/community/[postId]">) {
  const user = await openCommunity(), { postId } = await params;
  const [post, noClass] = await Promise.all([onePost(postId, user), needsClass(user)]);
  if (!post) notFound();
  return <div className="space-y-4"><h1 className="sr-only">Post by {post.author.name}</h1><PostCard post={post} whole />{noClass && <JoinToPost />}<Comments postId={post.id} name={user.name} photo={user.photo} first={await commentsOf(post.id, user)} canWrite={!noClass} /></div>;
}
