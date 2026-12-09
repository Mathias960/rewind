export let currentUser = null;

export async function initAuth() {
  // Handle email confirmation redirect (Supabase puts token in URL hash)
  if (location.hash.includes('access_token') || location.hash.includes('type=signup')) {
    const { data: { session } } = await window.supabase.auth.getSession();
    if (session) {
      currentUser = session.user;
      location.hash = '#/home';
      return;
    }
  }

  const { data: { session } } = await window.supabase.auth.getSession();
  currentUser = session?.user ?? null;

  window.supabase.auth.onAuthStateChange((_event, session) => {
    currentUser = session?.user ?? null;
    window.dispatchEvent(new CustomEvent('auth-change', { detail: currentUser }));
  });
}

export async function signUp(email, password, username) {
  const { data, error } = await window.supabase.auth.signUp({ email, password });
  if (error) throw error;

  // Create profile row
  await window.supabase.from('profiles').insert({
    id: data.user.id,
    username: username.toLowerCase().trim(),
    display_name: username,
  });

  return data;
}

export async function signIn(email, password) {
  const { data, error } = await window.supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signOut() {
  await window.supabase.auth.signOut();
  location.hash = '#/';
}
