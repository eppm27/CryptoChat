import React, { useState, useEffect } from "react";
import usePageTitle from "../utils/usePageTitle";
import CreateTables from "../components/CreateTables.jsx";
import AddModal from "../components/AddModal.jsx";
import { fetchUserData } from "../services/userAPI.jsx";
import { Card, Button, Skeleton, BitMessage } from "../components/ui/index";
import PageHeader from "../components/PageHeader";

const SavedPage = () => {
  usePageTitle("Saved questions");
  const [refreshKey, setRefreshKey] = useState(0);
  const [openModal, setOpenModal] = useState(false);
  const [savedPromptsData, setSavedPromptsData] = useState(null);
  const [userData, setUserData] = useState(null);

  useEffect(() => {
    const loadUserData = async () => {
      try {
        const user = await fetchUserData();
        setUserData(user);
        setSavedPromptsData(user.savedPrompts);
      } catch (err) {
        console.error("Error fetching user data:", err);
      }
    };
    loadUserData();
  }, [refreshKey]);

  const addClicked = () => setOpenModal(true);
  const closeModal = () => setOpenModal(false);

  const handleAddedSuccessfully = () => {
    setRefreshKey((prev) => prev + 1); // table refresh
  };

  return (
    <div className="px-4 pb-16 pt-10 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <PageHeader
          title="Saved questions"
          purpose="Questions you've saved, ready to ask Bit again in one click."
          section="bit"
          actions={
            savedPromptsData && savedPromptsData.length > 0 ? (
              <Button onClick={addClicked}>Add a question</Button>
            ) : null
          }
        />

        {/* Saved Prompts Table */}
        {savedPromptsData ? (
          savedPromptsData.length === 0 ? (
            <BitMessage
              mood="empty"
              title="No saved questions yet"
              className="border-y border-rule"
              action={
                <Button onClick={addClicked} size="lg">
                  Add your first question
                </Button>
              }
            >
              Save a question from a chat, or add one here.
            </BitMessage>
          ) : (
            <div>
              <CreateTables
                inputTableType="savedPage"
                userData={userData}
                onSuccess={handleAddedSuccessfully}
              />
            </div>
          )
        ) : (
          <Card className="p-5">
            <div className="space-y-4">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="flex items-start space-x-4 p-4">
                  <Skeleton className="h-10 w-10 rounded-lg" />
                  <div className="flex-1 space-y-3">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-2/3" />
                    <div className="flex items-center space-x-2 mt-2">
                      <Skeleton className="h-3 w-16" />
                      <Skeleton className="h-3 w-20" />
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <Skeleton className="h-8 w-8 rounded" />
                    <Skeleton className="h-8 w-8 rounded" />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Add Modal */}
        {openModal && (
          <AddModal
            closeModal={closeModal}
            onSuccess={handleAddedSuccessfully}
            modalType="savedPrompts"
            userData={userData}
          />
        )}
      </div>
    </div>
  );
};

export default SavedPage;
