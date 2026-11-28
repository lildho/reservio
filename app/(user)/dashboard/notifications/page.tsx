import type { Metadata } from "next";
import { Suspense } from "react";
import { NotificationInbox, NotificationInboxSkeleton } from "@/components/notifications/notification-inbox";
import { PageHeader } from "@/components/shared/page-header";

export const metadata: Metadata = { title: "Notifikasi" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function UserNotificationsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Pusat Informasi"
        title="Notifikasi"
        description="Pantau pembaruan status pengajuan reservasi Anda."
      />
      <Suspense fallback={<NotificationInboxSkeleton />}>
        <NotificationInbox basePath="/dashboard/notifications" searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
