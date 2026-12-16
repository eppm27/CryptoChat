import React, { useEffect, useState } from "react";
import usePageTitle from "../utils/usePageTitle";
import CreateTables from "../components/CreateTables.jsx";
import AddModal from "../components/AddModal.jsx";
import { fetchUserData } from "../services/userAPI.jsx";
import { Card, Button, Skeleton, BitMessage } from "../components/ui/index";
import PageHeader from "../components/PageHeader";

const WatchlistPage = () => {
  usePageTitle("Watchlist");
  const [openModal, setOpenModal] = useState(false);
  const [watchlistData, setWatchlistData] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [userData, setUserData] = useState(null);

  const addClicked = () => setOpenModal(true);
  const closeModal = () => setOpenModal(false);

  useEffect(() => {
    const loadUserData = async () => {
      try {
        const user = await fetchUserData();
        setWatchlistData(user.watchlist);
        setUserData(user);
      } catch (err) {
        console.error("Error fetching user data:", err);
      }
    };
    loadUserData();
  }, [refreshKey]);

  const handleAddedSuccessfully = () => {
    setRefreshKey((prev) => prev + 1);
  };

  return (
    <div className="px-4 pb-16 pt-10 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <PageHeader
          title="Watchlist"
          purpose="Coins you want to keep an eye on, without buying them."
          section="coins"
          actions={
            watchlistData && watchlistData.length > 0 ? (
              <Button onClick={addClicked}>Add a coin</Button>
            ) : null
          }
        />

        {/* Watchlist Content */}
        {watchlistData ? (
          watchlistData.length === 0 ? (
            <BitMessage
              mood="empty"
              title="Your watchlist is empty"
              className="border-y border-rule"
              action={
                <Button onClick={addClicked} size="lg">
                  Add your first coin
                </Button>
              }
            >
              Add a coin to follow its price here. Watching a coin doesn't cost anything.
            </BitMessage>
          ) : (
            <div>
              <CreateTables
                inputTableType="watchlistPage"
                userData={userData}
                onSuccess={handleAddedSuccessfully}
              />
            </div>
          )
        ) : (
          <Card className="p-5">
            <div className="space-y-4">
              {Array.from({ length: 8 }).map((_, index) => (
                <div key={index} className="flex items-center space-x-4 p-4">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center justify-between">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-4 w-16" />
                    </div>
                    <div className="flex items-center justify-between">
                      <Skeleton className="h-3 w-16" />
                      <Skeleton className="h-3 w-12" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Skeleton className="h-8 w-20" />
                    <Skeleton className="h-6 w-16" />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Modal */}
        {openModal && (
          <AddModal
            closeModal={closeModal}
            onSuccess={handleAddedSuccessfully}
            modalType="watchlist"
            userData={userData}
          />
        )}
      </div>
    </div>
  );
};

export default WatchlistPage;
