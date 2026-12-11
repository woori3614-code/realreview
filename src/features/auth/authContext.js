// 이 파일이 하는 일: 로그인 정보를 담는 React Context와 useAuth() 훅.
import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)

export function useAuth() {
  return useContext(AuthContext)
}
