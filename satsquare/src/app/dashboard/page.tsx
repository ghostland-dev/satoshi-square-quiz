"use client";
import React, { useState } from "react";
import PageHeader from "@/components/PageHeader/PageHeader";
import Sidebar from "@/components/Sidebar/page";
import { FaCalendarAlt, FaGamepad, FaHome } from "react-icons/fa";
import EventCreationModal from "@/components/EventCreationModal/EventCreationModal";

export default function Dashboard() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleOpenModal = () => {
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  return (
    <>
      <div className="w-full bg-[#f6f4ff] flex min-h-screen">
        <Sidebar />

        <div className="p-4 ml-16 bg-transparent w-full flex flex-col justify-between gap-4">
          <PageHeader
            title="Dashboard"
            icon={<FaHome className="scale-[1.5]" color="#4f6fe8" />}
          />
          <div className="bg-white/90 border border-white rounded-2xl shadow-panel p-8 h-full flex justify-center items-center">
            <div className="flex item-center justify-around w-full gap-6 flex-wrap">
              <div className="flex flex-col items-stretch justify-between p-4 gap-4 min-w-[240px]">
                <button className="flex items-center p-4 bg-[#f6f4ff] rounded-2xl shadow-sm w-full hover:bg-[#eef1fb] transition">
                  <div className="p-4 bg-main rounded-full">
                    <FaGamepad className="text-white scale-[180%]" />
                  </div>
                  <span className="ml-4 font-bold text-[#4f6fe8]">
                    Create a quiz
                  </span>
                </button>
                <button
                  className="flex items-center p-4 bg-[#f6f4ff] rounded-2xl shadow-sm w-full hover:bg-[#eef1fb] transition"
                  onClick={handleOpenModal}
                >
                  <div className="p-4 bg-main rounded-full">
                    <FaCalendarAlt className="text-white scale-[160%]" />
                  </div>
                  <span className="ml-4 font-bold text-[#4f6fe8]">
                    Create an event
                  </span>
                </button>
              </div>
              <div className="flex flex-col items-center justify-center px-4 py-2">
                <div className="flex flex-col items-center p-8 bg-[#f6f4ff] rounded-2xl shadow-sm gap-4 min-w-[280px]">
                  <div className="flex flex-row items-center">
                    <div className="p-4 bg-main rounded-full">
                      <FaCalendarAlt className="text-white scale-[160%]" />
                    </div>
                    <span className="ml-4 font-bold text-[#4f6fe8]">
                      Join an event
                    </span>
                  </div>
                  <input
                    type="text"
                    placeholder="Event PIN code"
                    className="ss-input"
                  />
                  <button className="ss-btn">
                    Confirm
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <EventCreationModal isOpen={isModalOpen} onClose={handleCloseModal} />
    </>
  );
}
