import {
  Card,
  CardLoader,
  CardTitle,
  Checkbox,
  Form,
  FormField,
  SiteGeneralConfigurationSurface,
} from "@netlify/sdk/ui/react/components";
import { SiteSettingsSchema } from "../../schema/SiteSettings";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTRPC } from "../trpc";

const DEFAULT_SITE_SETTINGS = {
  enabled: false,
  reason: "",
}

export const SiteGeneralConfiguration = () => {

  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const siteSettingsQuery = useQuery(trpc.siteSettings.read.queryOptions());
  const siteSettingsMutation = useMutation(trpc.siteSettings.update.mutationOptions({
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: trpc.siteSettings.read.queryKey() });
    },
  }));

  const onSubmit = (values: { enabled: boolean, reason: string })=> {
    siteSettingsMutation.mutateAsync(values);
  }

  if (siteSettingsQuery.isLoading) {
    return (
      <SiteGeneralConfigurationSurface>
        <CardLoader />
      </SiteGeneralConfigurationSurface>
    );
  }

  return (
    <SiteGeneralConfigurationSurface>
      <Card>
        <CardTitle className="tw-mb-6">Configure maintenance</CardTitle>
        <Form 
          defaultValues={siteSettingsQuery.data ?? DEFAULT_SITE_SETTINGS}
          schema={SiteSettingsSchema} 
          onSubmit={onSubmit}
        >
          <Checkbox name="enabled" label="Maintenance mode activation" />
          <FormField type="textarea" name="reason" label="Maintenance reason provided" />
        </Form>
      </Card>
    </SiteGeneralConfigurationSurface>
  );
};
