type SectionHeadingProps = {
  children: React.ReactNode;
  className?: string;
};

export function SectionHeading({ children, className }: SectionHeadingProps) {
  return (
    <div className={className}>
      <h3 className="text-base font-semibold">{children}</h3>
    </div>
  );
}
