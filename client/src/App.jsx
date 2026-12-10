import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './pages/Home.jsx';
import ItemDetail from './pages/ItemDetail.jsx';
import ClaimForm from './pages/ClaimForm.jsx';
import ClaimTrack from './pages/ClaimTrack.jsx';
import ClaimLookup from './pages/ClaimLookup.jsx';
import NotFound from './pages/NotFound.jsx';
import ReportForm from './pages/ReportForm.jsx';
import AdminLogin from './pages/admin/Login.jsx';
import AdminDashboard from './pages/admin/Dashboard.jsx';
import AdminItems from './pages/admin/Items.jsx';
import ItemForm from './pages/admin/ItemForm.jsx';
import AdminClaims from './pages/admin/Claims.jsx';
import PrintTags from './pages/admin/PrintTags.jsx';
import ClaimScan from './pages/admin/ClaimScan.jsx';
import Layout from './components/Layout.jsx';
import RequireAuth from './components/RequireAuth.jsx';
import LoadingScreen from './components/LoadingScreen.jsx';

function App() {
  const [booting, setBooting] = useState(true);
  useEffect(() => { document.body.classList.add('is-booting'); return () => document.body.classList.remove('is-booting'); }, []);
  const finishBoot = () => { setBooting(false); document.body.classList.remove('is-booting'); };

  return <>
    {booting && <LoadingScreen onComplete={finishBoot} />}
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout><Home /></Layout>} />
        <Route path="/items/:token" element={<Layout><ItemDetail /></Layout>} />
        <Route path="/report" element={<Layout><ReportForm /></Layout>} />
        <Route path="/t/:token" element={<Layout><ClaimForm /></Layout>} />
        <Route path="/claim/:token" element={<Layout><ClaimForm /></Layout>} />
        <Route path="/track" element={<Layout><ClaimLookup /></Layout>} />
        <Route path="/track/:claimToken" element={<Layout><ClaimTrack /></Layout>} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<Layout admin><RequireAuth><AdminDashboard /></RequireAuth></Layout>} />
        <Route path="/admin/items" element={<Layout admin><RequireAuth><AdminItems /></RequireAuth></Layout>} />
        <Route path="/admin/items/new" element={<Layout admin><RequireAuth><ItemForm /></RequireAuth></Layout>} />
        <Route path="/admin/items/:id/edit" element={<Layout admin><RequireAuth><ItemForm /></RequireAuth></Layout>} />
        <Route path="/admin/claims" element={<Layout admin><RequireAuth><AdminClaims /></RequireAuth></Layout>} />
        <Route path="/admin/scan" element={<Layout admin><RequireAuth><ClaimScan /></RequireAuth></Layout>} />
        <Route path="/admin/scan/:claimToken" element={<Layout admin><RequireAuth><ClaimScan /></RequireAuth></Layout>} />
        <Route path="/admin/print" element={<Layout admin><RequireAuth><PrintTags /></RequireAuth></Layout>} />
        <Route path="/not-found" element={<Layout><NotFound /></Layout>} />
        <Route path="*" element={<Layout><NotFound /></Layout>} />
      </Routes>
    </BrowserRouter>
  </>;
}

export default App;
