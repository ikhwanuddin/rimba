/* RIMBA: "what's new" introductions an account has finished (see
 * app/components/intro). Only the feature key is stored. */
import { AxiosInstance } from "axios";
import { z } from "zod";

const DEFAULT_ENDPOINTS = {
  list: "/api/v1/feature_intros/",
  finish: "/api/v1/feature_intros/",
};

export function registerFeatureIntrosAPI(
  instance: AxiosInstance,
  endpoints: typeof DEFAULT_ENDPOINTS = DEFAULT_ENDPOINTS,
) {
  async function list(): Promise<string[]> {
    const { data } = await instance.get(endpoints.list);
    return z.array(z.string()).parse(data);
  }

  async function finish(feature: string): Promise<string[]> {
    const { data } = await instance.post(endpoints.finish, null, {
      params: { feature },
    });
    return z.array(z.string()).parse(data);
  }

  return { list, finish } as const;
}
