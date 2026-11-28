// Replace these URLs with /assets/events/... paths when local photos are added.
const photo = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=85`;

const categoryCoverImageMap = new Map([
  ["Music", photo("photo-1470229722913-7c0e2dbbafd3")],
  ["Arts & culture", photo("photo-1579783902614-a3fb3927b6a5")],
  ["Food & drink", photo("photo-1414235077428-338989a2e8c0")],
  ["Comedy", photo("photo-1516280440614-37939bbacd81")],
  ["Outdoors", photo("photo-1464822759023-fed622ff2c3b")],
]);

export const eventCategories = [...categoryCoverImageMap.keys()];

export function eventCoverImage(category: string): string {
  const image = categoryCoverImageMap.get(category);

  if (image === undefined) {
    throw new Error(`No cover image configured for category: ${category}`);
  }

  return image;
}
