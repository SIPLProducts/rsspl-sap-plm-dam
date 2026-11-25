export const EmptyState = ({ icon: Icon, title, hint }: { icon: React.ElementType; title: string; hint: string }) => (
  <div className="flex flex-col items-center justify-center py-12 text-center">
    <div className="rounded-full bg-muted p-3 mb-3"><Icon className="h-6 w-6 text-muted-foreground" /></div>
    <p className="font-medium">{title}</p>
    <p className="text-sm text-muted-foreground mt-1">{hint}</p>
  </div>
);
