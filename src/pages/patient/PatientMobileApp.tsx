import React, { useEffect, useMemo, useState } from 'react';
import { useEHR } from '../../context/EHRContext';
import { DigitalHealthCard } from '../../components/DigitalHealthCard';
import { RecordDetailModal } from '../../components/RecordDetailModal';
import { MedicalRecord } from '../../types/ehr';
import {
  Activity, Bell, CalendarDays, CheckCircle2, ChevronRight, ClipboardList, FileText,
  Fingerprint, Home, LockKeyhole, LogOut, ShieldCheck,
  Stethoscope, UserRound, UserPlus, WalletCards, X
} from 'lucide-react';

type Tab = 'home' | 'records' | 'health-id' | 'privacy' | 'profile';

export function PatientMobileApp() {
  const { session, patients, records, consents, login, logout, registerPatient, updateConsentStatus } = useEHR();
  const [authMode, setAuthMode] = useState<'welcome' | 'register' | 'login'>('welcome');
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [pendingAutoLogin, setPendingAutoLogin] = useState<{ email: string; password: string } | null>(null);
  const [registration, setRegistration] = useState({
    fullName: '', dob: '', gender: 'Male' as 'Male' | 'Female' | 'Other',
    mobile: '', email: '', password: '', bloodGroup: 'O+' as 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-',
    address: '', emergencyContact: '',
  });
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [tab, setTab] = useState<Tab>('home');
  const [selectedRecord, setSelectedRecord] = useState<MedicalRecord | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  useEffect(() => {
    if (!pendingAutoLogin) return;
    const result = login('patient', pendingAutoLogin.email, pendingAutoLogin.password);
    if (result.ok) {
      setAuthNotice('Registration successful. Your MedWallet Health ID is ready.');
      setAuthMode('welcome');
      setPendingAutoLogin(null);
    }
  }, [patients, pendingAutoLogin, login]);
  const patient = session?.role === 'patient' ? patients.find(p => p.id === session.userId) : null;
  const patientRecords = useMemo(() => patient ? records.filter(r => r.patientId === patient.id).sort((a,b) => b.visitDate.localeCompare(a.visitDate)) : [], [records, patient]);
  const patientConsents = useMemo(() => patient ? consents.filter(c => c.patientId === patient.id) : [], [consents, patient]);
  const pending = patientConsents.filter(c => c.status === 'pending');

  if (!patient) return (
    <main className="min-h-screen bg-[#edf3f4] flex items-center justify-center p-4">
      <section className="w-full max-w-sm overflow-hidden rounded-[2rem] border-[7px] border-slate-900 bg-white shadow-2xl">
        <div className="bg-gradient-to-br from-teal-800 to-teal-600 px-7 pb-7 pt-8 text-center text-white">
          <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-white/15"><Activity size={30}/></div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-teal-100">MedWallet Patient App</p>
          <h1 className="mt-2 text-2xl font-extrabold">Your health, in one place.</h1>
          <p className="mt-2 text-xs leading-5 text-teal-100">Create your patient profile once and use your unique Health ID at every connected hospital.</p>
        </div>
        <div className="p-6">
          {authNotice && <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">{authNotice}</div>}
          {authError && <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{authError}</div>}
          {authMode === 'welcome' && <>
            <button onClick={() => { setAuthMode('register'); setAuthError(''); }} className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3.5 text-sm font-bold text-white hover:bg-teal-800"><UserPlus size={17}/> Register as a new patient</button>
            <button onClick={() => { setAuthMode('login'); setAuthError(''); }} className="mt-3 w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-bold text-slate-700 hover:bg-slate-50">Already registered? Sign in</button>
            <div className="mt-5 rounded-xl bg-slate-50 p-3 text-center">
              <p className="text-[10px] text-slate-500">Demo account</p>
              <p className="mt-1 text-xs font-bold text-slate-700">Arun Kumar · MED-2026-000001</p>
              <button onClick={() => { const r = login('patient','patient@demo.com','patient123'); if (!r.ok) setAuthError(r.error || 'Unable to sign in.'); }} className="mt-2 text-xs font-semibold text-teal-700">Continue with demo patient</button>
            </div>
          </>}
          {authMode === 'register' && <>
            <div className="mb-4 flex items-center justify-between"><div><h2 className="text-lg font-extrabold text-slate-900">New patient registration</h2><p className="mt-1 text-[11px] text-slate-500">Your details are used to create one permanent Health ID.</p></div><button onClick={() => setAuthMode('welcome')} className="rounded-full p-2 text-slate-400 hover:bg-slate-100"><X size={17}/></button></div>
            <form className="space-y-3" onSubmit={(e) => {
              e.preventDefault(); setAuthError(''); setAuthNotice('');
              const email = registration.email.trim().toLowerCase();
              const mobile = registration.mobile.trim();
              if (patients.some(p => p.email.toLowerCase() === email || p.mobile.trim() === mobile)) {
                setAuthError('An account already exists with this email or mobile number. Please sign in instead.'); return;
              }
              if (!/^\d{10}$/.test(mobile)) { setAuthError('Enter a valid 10-digit mobile number.'); return; }
              if (registration.password.length < 6) { setAuthError('Password must contain at least 6 characters.'); return; }
              try {
                registerPatient({ ...registration, email, mobile });
                setLoginForm({ email, password: registration.password });
                setPendingAutoLogin({ email, password: registration.password });
              } catch { setAuthError('Registration could not be completed. Please try again.'); }
            }}>
              <Field label="Full name"><input required value={registration.fullName} onChange={e=>setRegistration(v=>({...v,fullName:e.target.value}))} placeholder="Enter your full name" className={fieldClass}/></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Date of birth"><input required type="date" max={new Date().toISOString().slice(0,10)} value={registration.dob} onChange={e=>setRegistration(v=>({...v,dob:e.target.value}))} className={fieldClass}/></Field>
                <Field label="Gender"><select value={registration.gender} onChange={e=>setRegistration(v=>({...v,gender:e.target.value as 'Male'|'Female'|'Other'}))} className={fieldClass}><option>Male</option><option>Female</option><option>Other</option></select></Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Mobile number"><input required inputMode="numeric" maxLength={10} value={registration.mobile} onChange={e=>setRegistration(v=>({...v,mobile:e.target.value.replace(/\D/g,'' )}))} placeholder="10-digit number" className={fieldClass}/></Field>
                <Field label="Blood group"><select value={registration.bloodGroup} onChange={e=>setRegistration(v=>({...v,bloodGroup:e.target.value as typeof registration.bloodGroup}))} className={fieldClass}>{['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(g=><option key={g}>{g}</option>)}</select></Field>
              </div>
              <Field label="Email address"><input required type="email" value={registration.email} onChange={e=>setRegistration(v=>({...v,email:e.target.value}))} placeholder="name@example.com" className={fieldClass}/></Field>
              <Field label="Create password"><input required type="password" minLength={6} value={registration.password} onChange={e=>setRegistration(v=>({...v,password:e.target.value}))} placeholder="At least 6 characters" className={fieldClass}/></Field>
              <Field label="Address"><textarea required rows={2} value={registration.address} onChange={e=>setRegistration(v=>({...v,address:e.target.value}))} placeholder="Door no, street, city, PIN code" className={fieldClass}/></Field>
              <Field label="Emergency contact number"><input required inputMode="tel" value={registration.emergencyContact} onChange={e=>setRegistration(v=>({...v,emergencyContact:e.target.value}))} placeholder="Emergency contact" className={fieldClass}/></Field>
              <button type="submit" className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3.5 text-sm font-bold text-white hover:bg-teal-800"><CheckCircle2 size={17}/> Create my Health ID</button>
            </form>
            <p className="mt-3 text-center text-[10px] leading-4 text-slate-400">By registering, you confirm that the information provided is accurate.</p>
          </>}
          {authMode === 'login' && <>
            <div className="mb-4 flex items-center justify-between"><div><h2 className="text-lg font-extrabold">Patient sign in</h2><p className="mt-1 text-[11px] text-slate-500">Use the email and password from registration.</p></div><button onClick={() => setAuthMode('welcome')} className="rounded-full p-2 text-slate-400 hover:bg-slate-100"><X size={17}/></button></div>
            <form className="space-y-3" onSubmit={e=>{e.preventDefault();setAuthError('');const r=login('patient',loginForm.email,loginForm.password);if(!r.ok)setAuthError(r.error||'Invalid login details.');}}>
              <Field label="Email address"><input required type="email" value={loginForm.email} onChange={e=>setLoginForm(v=>({...v,email:e.target.value}))} className={fieldClass} placeholder="name@example.com"/></Field>
              <Field label="Password"><input required type="password" value={loginForm.password} onChange={e=>setLoginForm(v=>({...v,password:e.target.value}))} className={fieldClass} placeholder="Your password"/></Field>
              <button type="submit" className="w-full rounded-xl bg-teal-700 px-4 py-3.5 text-sm font-bold text-white hover:bg-teal-800">Sign in securely</button>
            </form>
          </>}
          <a href={import.meta.env.BASE_URL} className="mt-5 block text-center text-xs text-slate-400">Back to MedWallet website</a>
        </div>
      </section>
    </main>
  );

  const tabs: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'records', label: 'Records', icon: FileText },
    { id: 'health-id', label: 'Health ID', icon: Fingerprint },
    { id: 'privacy', label: 'Privacy', icon: ShieldCheck },
    { id: 'profile', label: 'Profile', icon: UserRound },
  ];

  return (
    <div className="min-h-screen bg-[#edf3f4] text-slate-900 md:py-8">
    <div className="relative mx-auto flex h-[800px] max-h-[90vh] min-h-[650px] w-full max-w-[350px] flex-col overflow-hidden rounded-[2rem] border-[7px] border-slate-900 bg-[#f8fbfb] shadow-2xl">
        <div className="flex items-center justify-between bg-white px-5 pb-3 pt-4">
          <div className="flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-xl bg-teal-700 text-white"><Activity size={19}/></span><div><p className="text-sm font-extrabold tracking-tight">MedWallet</p><p className="text-[10px] text-slate-400">PATIENT MOBILE APP</p></div></div>
          <button onClick={() => setShowNotifications(v => !v)} className="relative grid h-10 w-10 place-items-center rounded-full bg-slate-50 text-slate-600" aria-label="Notifications"><Bell size={19}/>{pending.length > 0 && <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-white"/>}</button>
        </div>
        {showNotifications && <div className="mx-4 mt-2 rounded-2xl border border-teal-100 bg-teal-50 p-4"><div className="flex items-center justify-between"><p className="text-sm font-bold">Notifications</p><button onClick={() => setShowNotifications(false)}><X size={16}/></button></div><p className="mt-2 text-xs text-slate-600">{pending.length ? `${pending.length} hospital consent request(s) need your attention.` : 'You are all caught up. No pending notifications.'}</p>{pending.map(c => <p key={c.id} className="mt-2 text-xs font-medium text-teal-800">{c.hospitalName} · Consent requested</p>)}</div>}
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-24 pt-3">
          {tab === 'home' && <>
            {authNotice && <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-[11px] font-semibold text-emerald-800"><CheckCircle2 size={16}/>{authNotice}</div>}
            <div className="flex items-center justify-between"><div><p className="text-xs text-slate-500">Good day,</p><h1 className="mt-1 text-2xl font-extrabold tracking-tight">{patient.fullName.split(' ')[0]} 👋</h1><p className="mt-1 text-xs text-slate-500">Your unified health profile</p></div><img src={patient.avatarUrl} alt="Patient" className="h-12 w-12 rounded-2xl object-cover ring-2 ring-white" onError={e => { e.currentTarget.style.display='none'; }}/></div>
            <div className="mt-5 overflow-hidden rounded-3xl bg-gradient-to-br from-teal-800 to-teal-600 p-5 text-white shadow-lg"><div className="flex items-center justify-between"><span className="rounded-full bg-white/15 px-3 py-1 text-[10px] font-semibold tracking-wide">PATIENT HEALTH ID</span><Fingerprint size={22}/></div><p className="mt-5 text-xs text-teal-100">Your unique identity</p><p className="mt-1 text-xl font-bold tracking-wider">{patient.id}</p><div className="mt-5 flex items-end justify-between"><div><p className="text-[10px] text-teal-100">Blood group</p><p className="mt-1 text-lg font-bold">{patient.bloodGroup}</p></div><div className="rounded-xl bg-white p-2"><div className="grid h-12 w-12 grid-cols-4 gap-[2px]">{Array.from({length:16},(_,i)=><span key={i} className={`${[0,1,4,6,9,10,12,15].includes(i)?'bg-slate-900':'bg-white'} rounded-[1px]`}/>)}</div></div></div></div>
            <div className="mt-5 grid grid-cols-3 gap-2"><Stat label="Records" value={patientRecords.length} icon={<FileText size={16}/>}/><Stat label="Hospitals" value={new Set(patientRecords.map(r=>r.hospitalId)).size} icon={<Stethoscope size={16}/>}/><Stat label="Requests" value={pending.length} icon={<ShieldCheck size={16}/>}/></div>
            {pending.length > 0 && <button onClick={() => setTab('privacy')} className="mt-5 flex w-full items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-left"><span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-100 text-amber-700"><LockKeyhole size={19}/></span><span className="flex-1"><span className="block text-xs font-bold text-slate-800">Consent approval needed</span><span className="mt-1 block text-[11px] text-slate-500">Review {pending.length} hospital request(s)</span></span><ChevronRight size={17}/></button>}
            <SectionTitle title="Quick access"/><div className="mt-3 grid grid-cols-2 gap-3"><QuickAction icon={<WalletCards/>} title="My Health ID" subtitle="Show your ID card" onClick={()=>setTab('health-id')}/><QuickAction icon={<ClipboardList/>} title="Medical records" subtitle="Reports & prescriptions" onClick={()=>setTab('records')}/></div>
            <SectionTitle title="Recent medical records" action="View all" onAction={()=>setTab('records')}/>{patientRecords.slice(0,3).map(r=><RecordRow key={r.id} record={r} onClick={()=>setSelectedRecord(r)}/>)}{patientRecords.length===0 && <Empty text="No medical records available yet."/>}
            <SectionTitle title="Upcoming appointments"/><div className="rounded-2xl border border-slate-100 bg-white p-4">{patient.upcomingAppointments.length ? patient.upcomingAppointments.map(a=><div key={a.id} className="flex items-center gap-3 py-2"><span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-teal-700"><CalendarDays size={18}/></span><div className="min-w-0 flex-1"><p className="truncate text-xs font-bold">{a.doctorName}</p><p className="mt-1 truncate text-[11px] text-slate-500">{a.department} · {a.hospitalName}</p><p className="mt-1 text-[10px] text-teal-700">{a.date} · {a.time}</p></div></div>) : <Empty text="No upcoming appointments."/>}</div>
          </>}
          {tab === 'records' && <><PageHeading title="Medical records" subtitle={`${patientRecords.length} records in your health vault`}/><div className="mt-5 space-y-3">{patientRecords.map(r=><RecordRow key={r.id} record={r} onClick={()=>setSelectedRecord(r)}/>)}{!patientRecords.length&&<Empty text="Your medical records will appear here."/>}</div></>}
          {tab === 'health-id' && <><PageHeading title="My Health ID" subtitle="Your portable identity across the care network"/><div className="mt-5"><DigitalHealthCard patient={patient}/></div><div className="mt-4 rounded-2xl border border-teal-100 bg-teal-50 p-4 text-xs leading-5 text-teal-900">Show this digital card at a registered hospital to link your visit to your unified medical history. Record access remains subject to your consent.</div></>}
          {tab === 'privacy' && <><PageHeading title="Consent & privacy" subtitle="You control who can access your health records"/><div className="mt-4 rounded-2xl bg-teal-800 p-4 text-white"><ShieldCheck size={22}/><p className="mt-3 text-sm font-bold">Your records. Your permission.</p><p className="mt-1 text-xs leading-5 text-teal-100">Review each hospital request and approve or revoke access.</p></div><div className="mt-4 space-y-3">{patientConsents.map(c=><div key={c.id} className="rounded-2xl border border-slate-100 bg-white p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-bold">{c.hospitalName}</p><p className="mt-1 text-xs leading-5 text-slate-500">{c.purpose}</p><p className="mt-2 text-[10px] text-slate-400">Requested {new Date(c.requestedAt).toLocaleDateString()}</p></div><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${c.status==='approved'?'bg-emerald-50 text-emerald-700':c.status==='pending'?'bg-amber-50 text-amber-700':'bg-slate-100 text-slate-500'}`}>{c.status}</span></div>{c.status==='pending'&&<div className="mt-4 flex gap-2"><button onClick={()=>updateConsentStatus(c.id,'approved')} className="flex-1 rounded-xl bg-teal-700 py-2.5 text-xs font-bold text-white">Approve access</button><button onClick={()=>updateConsentStatus(c.id,'revoked')} className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-600">Decline</button></div>}{c.status==='approved'&&<button onClick={()=>updateConsentStatus(c.id,'revoked')} className="mt-3 rounded-lg border border-rose-100 px-3 py-2 text-[11px] font-semibold text-rose-600">Revoke access</button>}</div>)}{!patientConsents.length&&<Empty text="No hospital consent requests."/>}</div></>}
          {tab === 'profile' && <><PageHeading title="My profile" subtitle="Your personal health profile"/><div className="mt-5 flex items-center gap-4 rounded-2xl border border-slate-100 bg-white p-4"><img src={patient.avatarUrl} alt="Patient" className="h-16 w-16 rounded-2xl object-cover"/><div><p className="font-bold">{patient.fullName}</p><p className="mt-1 text-xs text-slate-500">{patient.id}</p><p className="mt-1 text-xs text-teal-700">Verified patient profile</p></div></div><div className="mt-3 divide-y divide-slate-100 rounded-2xl border border-slate-100 bg-white px-4">{[['Mobile',patient.mobile],['Email',patient.email],['Date of birth',patient.dob],['Gender',patient.gender],['Blood group',patient.bloodGroup],['Address',patient.address],['Emergency contact',patient.emergencyContact]].map(([k,v])=><div key={k} className="py-3"><p className="text-[10px] text-slate-400">{k}</p><p className="mt-1 text-xs font-semibold text-slate-700">{v||'Not provided'}</p></div>)}</div><button onClick={logout} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-rose-100 bg-white py-3 text-xs font-bold text-rose-600"><LogOut size={16}/> Sign out</button></>}
        </div>
        <nav className="absolute bottom-0 left-0 right-0 z-20 mx-auto flex w-full max-w-[430px] justify-around border-t border-slate-200 bg-white/95 px-1 pb-[max(env(safe-area-inset-bottom),10px)] pt-2 backdrop-blur md:rounded-b-[2rem]">{tabs.map(t=>{const Icon=t.icon;const active=tab===t.id;return <button key={t.id} onClick={()=>setTab(t.id)} className={`flex min-w-0 flex-1 flex-col items-center gap-1 py-1.5 text-[9px] font-semibold ${active?'text-teal-700':'text-slate-400'}`}><span className={`grid h-8 w-9 place-items-center rounded-xl ${active?'bg-teal-50':''}`}><Icon size={18}/></span>{t.label}</button>})}</nav>
        <RecordDetailModal record={selectedRecord} onClose={()=>setSelectedRecord(null)}/>
      </div>
    </div>
  );
}

const fieldClass = "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-800 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100";
function Field({label,children}:{label:string;children:React.ReactNode}) {
  return <label className="block text-[11px] font-semibold text-slate-600">{label}{children}</label>;
}

function Stat({label,value,icon}:{label:string;value:number;icon:React.ReactNode}){return <div className="rounded-2xl border border-slate-100 bg-white p-3"><span className="text-teal-700">{icon}</span><p className="mt-2 text-xl font-extrabold">{value}</p><p className="text-[10px] text-slate-500">{label}</p></div>}
function SectionTitle({title,action,onAction}:{title:string;action?:string;onAction?:()=>void}){return <div className="mt-7 flex items-center justify-between"><h2 className="text-sm font-extrabold">{title}</h2>{action&&<button onClick={onAction} className="text-[11px] font-bold text-teal-700">{action}</button>}</div>}
function QuickAction({icon,title,subtitle,onClick}:{icon:React.ReactNode;title:string;subtitle:string;onClick:()=>void}){return <button onClick={onClick} className="rounded-2xl border border-slate-100 bg-white p-4 text-left"><span className="text-teal-700">{icon}</span><p className="mt-3 text-xs font-bold">{title}</p><p className="mt-1 text-[10px] text-slate-500">{subtitle}</p></button>}
function PageHeading({title,subtitle}:{title:string;subtitle:string}){return <div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-teal-700">MedWallet PATIENT APP</p><h1 className="mt-2 text-2xl font-extrabold">{title}</h1><p className="mt-1 text-xs text-slate-500">{subtitle}</p></div>}
function Empty({text}:{text:string}){return <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-6 text-center text-xs text-slate-400">{text}</div>}
function RecordRow({record,onClick}:{record:MedicalRecord;onClick:()=>void}){return <button onClick={onClick} className="flex w-full items-center gap-3 rounded-2xl border border-slate-100 bg-white p-4 text-left"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-700"><FileText size={18}/></span><span className="min-w-0 flex-1"><span className="block truncate text-xs font-bold">{record.title}</span><span className="mt-1 block truncate text-[10px] text-slate-500">{record.category} · {record.hospitalName}</span><span className="mt-1 block text-[10px] text-slate-400">{record.visitDate}</span></span><ChevronRight size={16} className="shrink-0 text-slate-400"/></button>}
