import { createContext, useContext } from 'react'

export const RailContext = createContext(null)

// Chart, own tickets and every action on them. Filled in by RailProvider.
export const useRail = () => useContext(RailContext)
