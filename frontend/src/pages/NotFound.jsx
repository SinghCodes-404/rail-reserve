import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Train, Home } from 'lucide-react'
import Button from '../components/ui/Button'

export default function NotFound() {
  const navigate = useNavigate()
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="flex flex-col items-center justify-center py-24 text-center"
    >
      <div className="w-20 h-20 rounded-2xl bg-surface-100 flex items-center justify-center mb-6">
        <Train size={36} className="text-surface-300" />
      </div>
      <h1 className="text-4xl font-bold text-slate-900 mb-2">404</h1>
      <p className="text-lg font-medium text-slate-700 mb-1">Page not found</p>
      <p className="text-sm text-slate-400 mb-8 max-w-xs">
        This route doesn't exist. Head back to the dashboard.
      </p>
      <Button onClick={() => navigate('/')} className="gap-2">
        <Home size={16} />
        Back to Dashboard
      </Button>
    </motion.div>
  )
}
