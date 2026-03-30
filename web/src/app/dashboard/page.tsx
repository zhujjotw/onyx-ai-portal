import DashboardPage from "@/refresh-pages/DashboardPage";

export interface PageProps {
  searchParams: Promise<{ [key: string]: string }>;
}

export default async function Page(props: PageProps) {
  return <DashboardPage />;
}
