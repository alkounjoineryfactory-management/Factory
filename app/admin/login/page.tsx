"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { loginAdmin } from "@/app/actions";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Lock } from "lucide-react";

export default function AdminLoginPage() {
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    async function handleSubmit(formData: FormData) {
        setLoading(true);
        setError("");
        const result = await loginAdmin(formData);
        if (result?.error) {
            setError(result.error);
            setLoading(false);
        }
    }

    return (
        <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gray-50 relative overflow-hidden">
            <Card className="w-full max-w-md bg-white shadow-xl border-gray-200 relative z-10">
                <CardHeader className="text-center pb-6">
                    <div className="mx-auto w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center mb-4 border border-blue-100">
                        <ShieldCheck className="w-8 h-8 text-blue-600" />
                    </div>
                    <CardTitle className="text-2xl font-bold tracking-tight text-gray-900">Admin Access</CardTitle>
                    <CardDescription className="text-gray-500">Secure secure area for management</CardDescription>
                </CardHeader>
                <CardContent className="pb-8">
                    <form action={handleSubmit} className="space-y-6">
                        <div className="space-y-2">
                            <Label htmlFor="username" className="text-gray-700 font-medium">Username</Label>
                            <Input
                                id="username"
                                name="username"
                                placeholder="admin"
                                className="bg-gray-50 border-gray-200 focus:bg-white transition-colors"
                                autoComplete="off"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="password" className="text-gray-700 font-medium">Password</Label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                                <Input
                                    id="password"
                                    name="password"
                                    type="password"
                                    placeholder="••••••••"
                                    className="pl-10 bg-gray-50 border-gray-200 focus:bg-white transition-colors"
                                />
                            </div>
                        </div>

                        {error && (
                            <div className="p-3 rounded-md bg-red-50 border border-red-100 text-red-600 text-sm font-medium text-center animate-in fade-in slide-in-from-top-1">
                                {error}
                            </div>
                        )}

                        <Button
                            type="submit"
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 shadow-md shadow-blue-500/20"
                            disabled={loading}
                        >
                            {loading ? "Verifying..." : "Sign In to Dashboard"}
                        </Button>
                    </form>
                </CardContent>
            </Card>

            <p className="mt-8 text-center text-xs text-gray-400">
                &copy; {new Date().getFullYear()} Factory Manager.
            </p>
        </div>
    );
}
