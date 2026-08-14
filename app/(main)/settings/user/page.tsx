import { redirect } from 'next/navigation'

/** Old address of the settings stub — everything lives at /settings now. */
export default function UserSettingsPage() {
  redirect('/settings')
}
