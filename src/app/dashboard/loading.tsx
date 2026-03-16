export default function DashboardLoading() {
  return (
    <div className="w-full h-full flex flex-col space-y-4 md:space-y-6 animate-pulse p-2">
      {/* Top Stats Row Skeleton */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={`stat-${i}`} className="h-32 bg-slate-200 rounded-2xl w-full" />
        ))}
      </div>

      {/* Main Content Area Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main large chart/list section */}
        <div className="lg:col-span-2 space-y-4">
          <div className="h-96 bg-slate-200 rounded-2xl w-full" />
        </div>
        
        {/* Sidebar/Activity section */}
        <div className="space-y-4">
          <div className="h-96 bg-slate-200 rounded-2xl w-full" />
        </div>
      </div>
    </div>
  )
}
