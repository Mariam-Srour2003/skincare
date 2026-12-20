import { Camera } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { keyFromDate, todayKey } from "@/lib/dates";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { MediaUploader } from "@/components/media/media-uploader";
import { PhotoCompare } from "@/components/media/photo-compare";

export const metadata = { title: "Photos" };

export default async function PhotosPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const today = todayKey(user.timezone);
  const media = await prisma.progressMedia.findMany({
    where: { userId: user.id },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
  });
  const items = media.map((m) => ({
    id: m.id,
    date: keyFromDate(m.date),
    kind: m.kind,
    url: m.url,
    caption: m.caption,
    area: m.area,
  }));
  const hasToday = items.some((i) => i.date === today);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Photos"
        description="Photos and short videos of your skin over time. Compare any two to see what changed."
      />

      <Card className="p-5 sm:p-6">
        <CardHeader
          title={hasToday ? "Add more" : "Add today's photo"}
          description="Took one earlier and didn't upload it? Change the day before you add it."
        />
        <div className="mt-5">
          <MediaUploader today={today} />
        </div>
      </Card>

      {items.length ? (
        <PhotoCompare items={items} today={today} />
      ) : (
        <EmptyState icon={<Camera />} title="No photos yet">
          A photo every few days, in the same light, is the easiest way to see progress that&apos;s too slow to notice in the mirror.
        </EmptyState>
      )}
    </div>
  );
}
