export const primaryProjectOrder = ['cablescope','nirvanagni','lorapwn','ginti','slipper-zero','privacy-pi'] as const;
export const moreProjectOrder = ['trace','pid-vision','selene','dirac','samsara'] as const;
const catalog = [...primaryProjectOrder, ...moreProjectOrder];
const rank = (id: string) => {
  const index = (catalog as readonly string[]).indexOf(id);
  return index < 0 ? catalog.length : index;
};
export const comparePrimaryProjects = (a: {id:string}, b: {id:string}) => rank(a.id)-rank(b.id)||a.id.localeCompare(b.id);
