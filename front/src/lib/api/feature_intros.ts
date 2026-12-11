/* RIMBA: "what's new" introductions an account has been shown (see
 * app/components/intro). Per feature: how often it opened by itself, whether
 * the practice was finished, and whether it is due to open by itself again. */
import { AxiosInstance } from "axios";
import { z } from "zod";

const DEFAULT_ENDPOINTS = {
  list: "/api/v1/feature_intros/",
  finish: "/api/v1/feature_intros/",
};

export const IntroStateSchema = z.object({
  feature: z.string(),
  shown: z.number(),
  finished: z.boolean(),
  due: z.boolean(),
});
export type IntroState = z.infer<typeof IntroStateSchema>;

export function registerFeatureIntrosAPI(
  instance: AxiosInstance,
  endpoints: typeof DEFAULT_ENDPOINTS = DEFAULT_ENDPOINTS,
) {
  async function list(): Promise<IntroState[]> {
    const { data } = await instance.get(endpoints.list);
    return z.array(IntroStateSchema).parse(data);
  }

  /* shown: it opened by itself (a manual replay is not counted);
   * finished: the practice was done to the end */
  async function record({
    feature,
    shown,
    finished,
  }: {
    feature: string;
    shown: boolean;
    finished: boolean;
  }): Promise<IntroState[]> {
    const { data } = await instance.post(endpoints.finish, null, {
      params: { feature, shown, finished },
    });
    return z.array(IntroStateSchema).parse(data);
  }

  return { list, record } as const;
}
