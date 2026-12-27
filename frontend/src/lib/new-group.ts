// Held in memory, so that a reload or a later visit does not claim the group was just created.
let created: number | null = null;

/** The group this visit has just created. */
export const newGroup = {
  remember: (id: number) => {
    created = id;
  },
  is: (id: number) => created === id,
  forget: () => {
    created = null;
  },
};
