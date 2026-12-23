// Held in memory and not in the URL, so the address never reaches history or server logs.
let email: string | null = null;

/** The address of an account that was just created but could not be signed in. */
export const newAccount = {
  remember: (address: string) => {
    email = address;
  },
  email: () => email,
  forget: () => {
    email = null;
  },
};
