import { useState } from 'react'
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import AppRoutes from './routes/App.Routes';

function App() {
  const [count, setCount] = useState(0)

  return (
    <BrowserRouter>
    <AuthProvider>
        <AppRoutes />
    </AuthProvider>
      </BrowserRouter>
  )
}

export default App
