import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { logoutUser, fetchUserData } from "../services/userAPI";
import { Button, Skeleton } from "../components/ui";
import { isDemoMode } from "../demo/demoStore";

const ProfilePage = () => {
  const [userData, setUserData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logoutUser();
      navigate("/");
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  useEffect(() => {
    document.title = "Profile - CryptoChat";
    const loadUserData = async () => {
      try {
        setUserData(await fetchUserData());
      } catch (err) {
        console.error("Error fetching user data:", err);
      } finally {
        setIsLoading(false);
      }
    };
    loadUserData();
  }, []);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[720px] space-y-4 px-6 pb-16 pt-10" aria-label="Loading your profile">
        <Skeleton className="h-20 w-20" />
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  }

  const initials =
    `${userData?.firstName?.[0] || ""}${userData?.lastName?.[0] || ""}`.toUpperCase() || "?";
  const row =
    "flex min-h-[56px] w-full items-center justify-between gap-4 border-b border-rule text-left hover:text-amber";

  return (
    <div className="mx-auto max-w-[720px] px-6 pb-16 pt-10">
      <div className="flex items-center gap-5">
        {userData?.profileImage ? (
          <img src={userData.profileImage} alt="" className="h-20 w-20 object-cover" />
        ) : (
          <div
            className="flex h-20 w-20 shrink-0 items-center justify-center border border-rule font-display text-5xl text-amber"
            aria-hidden="true"
          >
            {initials}
          </div>
        )}
        <div className="min-w-0">
          <h1 className="truncate">
            {userData ? `${userData.firstName} ${userData.lastName}` : "Your profile"}
          </h1>
          <p className="mt-1 truncate text-muted">{userData?.email}</p>
        </div>
      </div>
      <p className="mt-4 text-sm text-muted">
        Member since {new Date(userData?.createdAt || Date.now()).getFullYear()}
        {isDemoMode() && " · this is the shared demo account"}
      </p>

      <section aria-labelledby="settings-heading" className="mt-10">
        <h2 id="settings-heading" className="mb-1 text-sm font-medium text-muted">
          Account
        </h2>
        <div className="border-t border-rule">
          <button type="button" className={row} onClick={() => navigate("/editProfile")}>
            <span>Edit profile</span>
            <span className="text-muted" aria-hidden="true">
              ›
            </span>
          </button>
          <Link to="/saved" className={row}>
            <span>Saved questions</span>
            <span className="text-muted" aria-hidden="true">
              ›
            </span>
          </Link>
          <button type="button" className={row} onClick={() => setShowLogoutConfirm(true)}>
            <span className="text-down">Sign out</span>
          </button>
        </div>
      </section>

      {showLogoutConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-screen/80 p-4"
          onClick={() => setShowLogoutConfirm(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-title"
            className="w-full max-w-sm border border-neutral-300 bg-panel p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="logout-title" className="mb-2 font-semibold">
              Sign out?
            </h2>
            <p className="mb-6 text-muted">You can sign back in at any time.</p>
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setShowLogoutConfirm(false)}
              >
                Cancel
              </Button>
              <Button variant="danger" className="flex-1" onClick={handleLogout}>
                Sign out
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfilePage;
