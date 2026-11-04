import { EditTeamMemberClient } from "@/features/settings/team-security/ui/edit-team-member-client";

type PageParams = { userId: string };
type PageProps = {
  params: Promise<PageParams>;
};

const page = async ({ params }: PageProps) => {
  const { userId } = await params;
  return <EditTeamMemberClient userId={userId} />;
};

export default page;
