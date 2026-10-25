export const primaryProjectOrder = ['cablescope','privacy-pi','slipper-zero','nirvanagni','lorapwn','ginti','pid-vision','selene','dirac','samsara','auralis'] as const;
const rank = (id: string) => {
  const index = (primaryProjectOrder as readonly string[]).indexOf(id);
  return index < 0 ? primaryProjectOrder.length : index;
};
export const comparePrimaryProjects = (a: {id:string}, b: {id:string}) => rank(a.id)-rank(b.id)||a.id.localeCompare(b.id);
