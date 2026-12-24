import { createUserAction, updateUserAction, deleteUserAction } from "../_actions/users";
import { getAdminMessages } from "@/lib/i18n/admin";
import { roleLabel } from "@/lib/i18n/messages";
import { getDefaultRole, getRoles } from "@/lib/roles";
import type { PublicUser } from "@/lib/users";
import { ActionForm } from "./action-form";
import { DeleteForm } from "./delete-form";
import { SelectField, TextField } from "./fields";
import { Notice, PageHeader } from "./page-header";
import { muted } from "./styles";

export async function UserEditor({
  user,
  saved = false,
  currentId,
}: {
  user?: PublicUser;
  saved?: boolean;
  currentId?: number;
}) {
  const [messages, roles] = await Promise.all([getAdminMessages(), getRoles()]);
  const defaultRole = await getDefaultRole(roles);
  const action = user ? updateUserAction.bind(null, user.id) : createUserAction;
  return (
    <div>
      <PageHeader title={user ? messages.meta.pages.editUser : messages.meta.pages.newUser} />
      {saved ? <Notice>{messages.common.saved}</Notice> : null}
      <ActionForm
        action={action}
        submitLabel={user ? messages.common.save : messages.common.create}
      >
        <TextField
          label={messages.users.login}
          name="login"
          defaultValue={user?.login}
          required
          autoComplete="username"
        />
        <TextField
          label={messages.users.displayName}
          name="displayName"
          defaultValue={user?.displayName}
          required
        />
        <TextField
          label={messages.users.email}
          name="email"
          type="email"
          defaultValue={user?.email}
          required
          autoComplete="email"
        />
        <SelectField
          label={messages.users.role}
          name="role"
          defaultValue={user?.role ?? defaultRole}
          options={Object.entries(roles).map(([slug, definition]) => ({
            value: slug,
            label: roleLabel(messages, slug, definition.name),
          }))}
        />
        <TextField
          label={user ? messages.users.newPassword : messages.users.password}
          name="password"
          type="password"
          autoComplete="new-password"
          required={!user}
        />
        <TextField
          label={messages.users.confirmPassword}
          name="confirm"
          type="password"
          autoComplete="new-password"
          required={!user}
        />
        {user ? <p className={muted}>{messages.users.passwordOptional}</p> : null}
      </ActionForm>
      {user && user.id !== currentId ? (
        <DeleteForm action={deleteUserAction.bind(null, user.id)} />
      ) : null}
    </div>
  );
}
