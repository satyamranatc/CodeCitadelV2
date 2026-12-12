import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PostCard, Replies } from "@/components/community";
import { onePost, repliesTo, openCommunity } from "@/server/community";
export const metadata: Metadata = { title: "Post" };
export default async function PostPage({ params }: PageProps<"/community/[postId]">) {
  const user = await openCommunity(), { postId } = await params;
  if (!user) return null;
  const post = await onePost(postId, user);
  if (!post) notFound();
  return <div className="space-y-4"><h1 className="sr-only">Post by {post.author.name}</h1><PostCard post={post} whole /><Replies postId={post.id} name={user.name} photo={user.photo} first={await repliesTo(post.id, user)} canReply /></div>;
}
