export type StringClassName<P> = Omit<P, "className"> & { readonly className?: string | undefined };
