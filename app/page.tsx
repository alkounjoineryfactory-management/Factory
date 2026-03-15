import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSystemSettings } from "@/app/actions";
import Link from "next/link";
import { Factory, ShieldCheck, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default async function Home() {
  const cookieStore = await cookies();
  const adminId = cookieStore.get("adminId")?.value;
  const employeeId = cookieStore.get("employeeId")?.value;

  // Smart Redirects
  if (adminId) {
    redirect("/admin");
  }
  if (employeeId) {
    redirect("/kiosk");
  }

  // Fetch Branding
  const settings = await getSystemSettings();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background Decoration */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] right-[-10%] w-[60%] h-[60%] rounded-full bg-indigo-100/50 blur-3xl"></div>
        <div className="absolute bottom-[-20%] left-[-10%] w-[60%] h-[60%] rounded-full bg-blue-100/50 blur-3xl"></div>
      </div>

      <div className="relative z-10 w-full max-w-4xl flex flex-col items-center">
        {/* Branding */}
        <div className="mb-12 flex flex-col items-center text-center">
          <div className="w-24 h-24 bg-white rounded-2xl shadow-xl flex items-center justify-center mb-6 animate-in zoom-in duration-500">
            {settings?.logoUrl ? (
              <img src={settings.logoUrl} alt="Logo" className="w-16 h-16 object-contain" />
            ) : (
              <Factory className="w-12 h-12 text-indigo-600" />
            )}
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-slate-900 mb-3 bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-700">
            {settings?.factoryName || "Factory Manager"}
          </h1>
          <p className="text-lg text-slate-500 max-w-lg">
            Select your portal to continue.
          </p>
        </div>

        {/* Portals */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-2xl px-4">
          {/* Admin Portal */}
          <Link href="/admin/login" className="group">
            <Card className="h-full border-2 border-slate-100 hover:border-indigo-100 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 overflow-hidden group-hover:bg-indigo-50/30">
              <CardContent className="p-8 flex flex-col items-center text-center h-full justify-center">
                <div className="w-16 h-16 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                  <ShieldCheck className="w-8 h-8" />
                </div>
                <h2 className="text-xl font-bold text-slate-800 mb-2">Management Portal</h2>
                <p className="text-sm text-slate-500 mb-6">
                  For Administrators, Managers, and Supervisors.
                </p>
                <Button className="w-full bg-indigo-600 group-hover:bg-indigo-700 transition-colors">
                  Admin Login
                </Button>
              </CardContent>
            </Card>
          </Link>

          {/* Kiosk Portal */}
          <Link href="/kiosk/login" className="group">
            <Card className="h-full border-2 border-slate-100 hover:border-emerald-100 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 overflow-hidden group-hover:bg-emerald-50/30">
              <CardContent className="p-8 flex flex-col items-center text-center h-full justify-center">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                  <User className="w-8 h-8" />
                </div>
                <h2 className="text-xl font-bold text-slate-800 mb-2">Woker Kiosk</h2>
                <p className="text-sm text-slate-500 mb-6">
                  For Factory Workers, Operators, and Staff.
                </p>
                <Button className="w-full bg-emerald-600 group-hover:bg-emerald-700 transition-colors">
                  Kiosk Login
                </Button>
              </CardContent>
            </Card>
          </Link>
        </div>

        <p className="mt-12 text-sm text-slate-400">
          Antigravity Systems &copy; {new Date().getFullYear()}
        </p>
      </div>
    </div>
  );
}
