import Dashboard from "@/app/dashboard/page";

import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
export default function Home() {
  return <>
  <ToastContainer />
   <Dashboard />
   </>
   ;
}
