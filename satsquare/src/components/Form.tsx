export default function Form({ children, className = "" }: any) {
  return <div className={`ss-panel ${className}`.trim()}>{children}</div>;
}