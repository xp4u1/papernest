/** Padded wrapper for the pages of the `(standard-page)` group, below the navbar. */
export default function PageContainer({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <div className="px-4 md:px-28 py-10">{children}</div>;
}
