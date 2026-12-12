import { PluginDetailClient } from "@/features/settings/plugins/ui/plugin-detail-client";

export const metadata = { title: "Plugin" };

export default async function PluginPage({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const { key } = await params;
  return <PluginDetailClient pluginKey={key} />;
}
