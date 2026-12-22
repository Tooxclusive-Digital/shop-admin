"use client";

import PageHeader from "@/shared/ui/page-header";
import CompanyAccountSection from "./company-settings";

export default function AccountSettings() {
  return (
    <div>
      <PageHeader title="Business details" />

      <div className="mt-6">
        <CompanyAccountSection />
      </div>
    </div>
  );
}
