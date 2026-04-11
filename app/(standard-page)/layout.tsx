export default function PageContainer({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <div className="px-28 py-10">{children}</div>;
}
