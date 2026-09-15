import { axiosInstance } from "@/shared/api/axios";
import { RegisterValues } from "./register.schema";

export const registerApi = {
  async register(values: RegisterValues, slug: string) {
    return axiosInstance.post(
      "/api/companies/register",
      { ...values, slug, role: "owner" },
      { withCredentials: true }
    );
  },

  async registerWithGoogle(values: {
    companyName: string;
    firstName: string;
    lastName: string;
    country: string;
    useCase: string;
    allowMarketingEmails?: boolean;
    ticket: string;
  }) {
    const slug = values.companyName.trim().toLowerCase().replace(/\s+/g, "-");
    return axiosInstance.post(
      "/api/companies/register/google",
      {
        companyName: values.companyName,
        slug,
        country: values.country,
        useCase: values.useCase,
        firstName: values.firstName,
        lastName: values.lastName,
        allowMarketingEmails: values.allowMarketingEmails,
        ticket: values.ticket,
      },
      { withCredentials: true }
    );
  },
};
