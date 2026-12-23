import { Post } from "../models/Post";
import { User } from "../models/User";

export interface PopularTag {
  name: string;
  count: number;
}

export const getPopularTags = async (): Promise<PopularTag[]> => {
  const tags = await Post.aggregate<PopularTag>([
    { $match: { status: "published" } },
    {
      $lookup: {
        from: User.collection.name,
        localField: "author",
        foreignField: "_id",
        as: "authorStatus",
      },
    },
    { $match: { "authorStatus.isActive": true } },
    { $unwind: "$tags" },
    { $match: { tags: { $nin: [""] } } },
    { $group: { _id: "$tags", count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $limit: 20 },
    { $project: { _id: 0, name: "$_id", count: 1 } },
  ]);

  return tags;
};
