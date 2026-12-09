import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { z } from "zod";

import useActiveUser from "@/app/hooks/api/useActiveUser";

import { Group, Input } from "@/lib/components/inputs/index";
import Button from "@/lib/components/ui/Button";

import { t } from "@/lib/i18n";
import type { User } from "@/lib/types";

const schema = z
  .object({
    password: z.string().min(8, "Minimal 8 karakter"),
    password2: z.string(),
  })
  .refine((data) => data.password === data.password2, {
    message: "Kata sandi tidak sama",
    path: ["password2"],
  });

type FormData = z.infer<typeof schema>;

export default function UserChangePassword(props: {
  user: User;
  onDone?: () => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    mode: "onChange",
    resolver: zodResolver(schema),
  });

  const {
    update: { mutate: updateUser },
  } = useActiveUser({ user: props.user });

  const handleChangePassword = (data: FormData) => {
    updateUser(
      { password: data.password },
      {
        onSuccess: () => {
          toast.success(t("Kata sandi diganti."));
          props.onDone?.();
        },
      },
    );
  };

  return (
    <form onSubmit={handleSubmit(handleChangePassword)}>
      <div className="mb-3">
        <Group
          label={t("Kata sandi baru")}
          name="password"
          error={errors.password?.message && t(errors.password.message)}
        >
          <Input
            type="password"
            autoComplete="new-password"
            {...register("password")}
          />
        </Group>
      </div>
      <div className="mb-3">
        <Group
          label={t("Ulangi kata sandi baru")}
          name="password2"
          error={errors.password2?.message && t(errors.password2.message)}
        >
          <Input
            type="password"
            autoComplete="new-password"
            {...register("password2")}
          />
        </Group>
      </div>
      <p className="mb-4 text-sm text-stone-500 dark:text-stone-400">
        {t("Minimal 8 karakter.")}
      </p>
      <Button
        type="submit"
        mode="filled"
        variant="primary"
        padding="py-2.5"
        className="w-full justify-center font-semibold"
      >
        {t("Simpan kata sandi")}
      </Button>
    </form>
  );
}
