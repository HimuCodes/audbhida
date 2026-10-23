export const primaryProjectOrder = ['cablescope', 'nirvanagni', 'lorapwn', 'ginti', 'slipper-zero'] as const;

export const comparePrimaryProjects = (a: { id: string }, b: { id: string }) =>
  primaryProjectOrder.indexOf(a.id as typeof primaryProjectOrder[number]) -
  primaryProjectOrder.indexOf(b.id as typeof primaryProjectOrder[number]);
