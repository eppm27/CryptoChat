import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchUserData, updateUserInfo } from "../services/userAPI";
import { message } from "antd";
import { Button, Card, Input, Skeleton } from "../components/ui";

const EditProfile = () => {
  const navigate = useNavigate();
  const [userData, setUserData] = useState();
  const [isLoading, setIsLoading] = useState(true);

  const saveUpdate = () => {
    const saveUpdateContent = async () => {
      try {
        const successMessage = await updateUserInfo({
          firstName: userData.firstName,
          lastName: userData.lastName,
        });
        message.success(successMessage);
      } catch (err) {
        console.error("update failed:", err);
      }
    };

    saveUpdateContent();
    navigate("/profile");
  };

  useEffect(() => {
    document.title = "Edit Profile - CryptoChat";
    const loadUserData = async () => {
      try {
        const user = await fetchUserData();
        setUserData(user);
      } catch (err) {
        console.error("Error fetching user data:", err);
      } finally {
        setIsLoading(false);
      }
    };

    loadUserData();
  }, []);

  const setField = (field) => (event) =>
    setUserData((prev) => ({ ...prev, [field]: event.target.value }));

  return (
    <div className="mx-auto max-w-md px-4 py-8">
      <h1 className="mb-4">Edit Profile</h1>
      <Card focus title="Name">
        <div className="space-y-4 p-5">
          {isLoading ? (
            <>
              <Skeleton className="h-[45px] w-full" />
              <Skeleton className="h-[45px] w-full" />
            </>
          ) : (
            <>
              <Input
                name="firstName"
                label="First name"
                autoComplete="given-name"
                value={userData?.firstName || ""}
                onChange={setField("firstName")}
              />
              <Input
                name="lastName"
                label="Last name"
                autoComplete="family-name"
                value={userData?.lastName || ""}
                onChange={setField("lastName")}
              />
              <div className="flex flex-col gap-2 pt-2 sm:flex-row">
                <Button className="flex-1" onClick={saveUpdate}>
                  Save Changes
                </Button>
                <Button variant="ghost" className="flex-1 border border-rule" onClick={() => navigate("/profile")}>
                  Cancel
                </Button>
              </div>
            </>
          )}
        </div>
      </Card>
    </div>
  );
};

export default EditProfile;
