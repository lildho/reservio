import type { Metadata } from "next";
import { Suspense } from "react";
import { NotificationInbox, NotificationInboxSkeleton } from "@/components/notifications/notification-inbox";
import { PageHeader } from "@/components/shared/page-header";

export const metadata: Metadata = { title: "Notifikasi" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function AdminNotificationsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Pusat Informasi"
        title="Notifikasi"
        description="Pembaruan aktivitas reservasi yang memerlukan perhatian admin."
      />
      <Suspense fallback={<NotificationInboxSkeleton />}>
        <NotificationInbox basePath="/admin/notifications" searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
