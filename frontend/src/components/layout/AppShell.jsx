import Navbar from './Navbar'
import MobileNav from './MobileNav'

export default function AppShell({ children }) {
  return (
    <div className="min-h-screen bg-surface-50">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-8">
        {children}
      </main>
      <MobileNav />
    </div>
  )
}
