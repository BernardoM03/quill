import { useNavigate } from 'react-router-dom'


import { logout } from '../api/auth'

export default function SignOutButton() {
    const navigate = useNavigate()

    function handleSignOut() {
        logout()
          .then(() => navigate('/login', { replace: true }))
          .catch(error => console.error('Error signing out:', error))
      }

      return (
        <button type="button" className="setting-button" onClick={handleSignOut}>
            Sign out
        </button>
      )

}