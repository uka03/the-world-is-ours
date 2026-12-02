-- CreateEnum
CREATE TYPE "DestinationCategory" AS ENUM ('LANDMARK', 'NATURAL_WONDER', 'UNESCO', 'BEACH_ISLAND', 'MOUNTAIN_HIKING', 'ADVENTURE', 'CULTURE', 'FOOD', 'FESTIVAL', 'ROMANTIC', 'HIDDEN_GEM');

-- CreateEnum
CREATE TYPE "ExperienceCategory" AS ENUM ('NATURE', 'ADVENTURE', 'CULTURE', 'FOOD', 'ROMANCE');

-- CreateEnum
CREATE TYPE "Difficulty" AS ENUM ('EASY', 'MODERATE', 'CHALLENGING', 'EXTREME');

-- CreateEnum
CREATE TYPE "VisitStatus" AS ENUM ('DREAM', 'PLANNED', 'VISITED');

-- CreateEnum
CREATE TYPE "BucketStatus" AS ENUM ('PLANNED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "TransportType" AS ENUM ('FLIGHT', 'TRAIN', 'BUS', 'FERRY', 'CAR', 'OTHER');

-- CreateEnum
CREATE TYPE "BudgetCategory" AS ENUM ('ACCOMMODATION', 'FOOD', 'TRANSPORTATION', 'FLIGHTS', 'ACTIVITIES', 'VISAS', 'INSURANCE', 'SHOPPING', 'EMERGENCY', 'SPECIAL');

-- CreateEnum
CREATE TYPE "SplitType" AS ENUM ('SHARED', 'PERSONAL');

-- CreateEnum
CREATE TYPE "Mood" AS ENUM ('BLISSFUL', 'ADVENTUROUS', 'PEACEFUL', 'ROMANTIC', 'CURIOUS', 'TIRED', 'HOMESICK');

-- CreateEnum
CREATE TYPE "MediaKind" AS ENUM ('IMAGE', 'VIDEO');

-- CreateEnum
CREATE TYPE "DocumentType" AS ENUM ('VISA', 'INSURANCE', 'FLIGHT', 'RESERVATION', 'VACCINATION', 'ENTRY_REQUIREMENT', 'OTHER');

-- CreateEnum
CREATE TYPE "DocumentStatus" AS ENUM ('TO_RESEARCH', 'IN_PROGRESS', 'READY', 'NOT_REQUIRED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "ChecklistKind" AS ENUM ('PACKING', 'HEALTH', 'PRE_DEPARTURE', 'CUSTOM');

-- CreateTable
CREATE TABLE "CoupleWorkspace" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "inviteCode" TEXT NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CoupleWorkspace_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "workspaceId" TEXT,
    "avatarUrl" TEXT,
    "nationality" TEXT,
    "travelStyle" TEXT,
    "favoriteDestinations" TEXT,
    "foodPreferences" TEXT,
    "adventurePreferences" TEXT,
    "passportNumberEnc" TEXT,
    "passportLast4" TEXT,
    "passportCountry" TEXT,
    "passportExpiry" DATE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Continent" (
    "id" TEXT NOT NULL,
    "code" VARCHAR(2) NOT NULL,
    "name" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL,

    CONSTRAINT "Continent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Country" (
    "id" TEXT NOT NULL,
    "iso3" CHAR(3) NOT NULL,
    "iso2" CHAR(2) NOT NULL,
    "ccn3" CHAR(3) NOT NULL,
    "name" TEXT NOT NULL,
    "officialName" TEXT NOT NULL,
    "capital" TEXT NOT NULL,
    "flag" TEXT NOT NULL,
    "continentId" TEXT NOT NULL,
    "subregion" TEXT NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "areaKm2" INTEGER NOT NULL,
    "languages" TEXT[],
    "currencies" TEXT[],
    "foods" TEXT[],
    "localExperience" TEXT NOT NULL,
    "bestTime" TEXT NOT NULL,
    "dailyBudgetUsd" INTEGER NOT NULL,
    "defaultYear" INTEGER NOT NULL,
    "isUnMember" BOOLEAN NOT NULL,

    CONSTRAINT "Country_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Landmark" (
    "id" TEXT NOT NULL,
    "countryId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Landmark_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Destination" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "countryId" TEXT NOT NULL,
    "category" "DestinationCategory" NOT NULL,
    "tags" "DestinationCategory"[],
    "description" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "bestSeason" TEXT NOT NULL,
    "durationDays" INTEGER NOT NULL,
    "budgetUsd" INTEGER NOT NULL,
    "workspaceId" TEXT,

    CONSTRAINT "Destination_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Experience" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "destination" TEXT NOT NULL,
    "countryId" TEXT,
    "category" "ExperienceCategory" NOT NULL,
    "imageUrl" TEXT,
    "estCostUsd" INTEGER NOT NULL,
    "difficulty" "Difficulty" NOT NULL,
    "bestSeason" TEXT NOT NULL,
    "isCurated" BOOLEAN NOT NULL DEFAULT false,
    "workspaceId" TEXT,

    CONSTRAINT "Experience_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CountryVisit" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "countryId" TEXT NOT NULL,
    "status" "VisitStatus" NOT NULL,
    "visitedAt" DATE,
    "notes" TEXT,
    "budgetUsd" INTEGER,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CountryVisit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BucketListItem" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "experienceId" TEXT,
    "destinationId" TEXT,
    "status" "BucketStatus" NOT NULL DEFAULT 'PLANNED',
    "completedAt" DATE,
    "notes" TEXT,
    "addedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BucketListItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Itinerary" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "yearNumber" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "region" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,

    CONSTRAINT "Itinerary_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ItineraryStop" (
    "id" TEXT NOT NULL,
    "itineraryId" TEXT NOT NULL,
    "countryId" TEXT,
    "label" TEXT,
    "position" INTEGER NOT NULL,
    "arrivalDate" DATE,
    "departureDate" DATE,
    "notes" TEXT,
    "completed" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "ItineraryStop_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ItineraryDay" (
    "id" TEXT NOT NULL,
    "stopId" TEXT NOT NULL,
    "date" DATE,
    "city" TEXT NOT NULL,
    "activities" TEXT,
    "costUsd" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ItineraryDay_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TravelBooking" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "stopId" TEXT,
    "type" "TransportType" NOT NULL,
    "provider" TEXT NOT NULL,
    "reference" TEXT,
    "fromPlace" TEXT NOT NULL,
    "toPlace" TEXT NOT NULL,
    "departAt" TIMESTAMP(3),
    "arriveAt" TIMESTAMP(3),
    "costUsd" INTEGER NOT NULL DEFAULT 0,
    "notes" TEXT,

    CONSTRAINT "TravelBooking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Accommodation" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "stopId" TEXT,
    "name" TEXT NOT NULL,
    "address" TEXT,
    "checkIn" DATE,
    "checkOut" DATE,
    "costUsd" INTEGER NOT NULL DEFAULT 0,
    "confirmation" TEXT,
    "url" TEXT,

    CONSTRAINT "Accommodation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Budget" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "currency" CHAR(3) NOT NULL DEFAULT 'USD',
    "totalMinCents" BIGINT NOT NULL,
    "totalMaxCents" BIGINT NOT NULL,
    "targetCents" BIGINT NOT NULL,

    CONSTRAINT "Budget_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BudgetAllocation" (
    "id" TEXT NOT NULL,
    "budgetId" TEXT NOT NULL,
    "category" "BudgetCategory" NOT NULL,
    "plannedCents" BIGINT NOT NULL,

    CONSTRAINT "BudgetAllocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Expense" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "description" TEXT NOT NULL,
    "category" "BudgetCategory" NOT NULL,
    "amountMinor" INTEGER NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "amountUsdCents" INTEGER NOT NULL,
    "countryId" TEXT,
    "paidById" TEXT,
    "split" "SplitType" NOT NULL DEFAULT 'SHARED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Expense_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExchangeRate" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "perUsd" DECIMAL(18,6) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExchangeRate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JournalEntry" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "authorId" TEXT,
    "date" DATE NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "countryId" TEXT,
    "locationName" TEXT,
    "lat" DOUBLE PRECISION,
    "lng" DOUBLE PRECISION,
    "mood" "Mood" NOT NULL DEFAULT 'PEACEFUL',
    "isFavorite" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JournalEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Media" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "uploadedById" TEXT,
    "kind" "MediaKind" NOT NULL,
    "url" TEXT NOT NULL,
    "storageKey" TEXT,
    "caption" TEXT,
    "journalEntryId" TEXT,
    "countryVisitId" TEXT,
    "bucketListItemId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Media_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DishLog" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "countryId" TEXT,
    "triedAt" DATE NOT NULL,
    "rating" INTEGER,

    CONSTRAINT "DishLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TravelDocument" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "ownerId" TEXT,
    "type" "DocumentType" NOT NULL,
    "title" TEXT NOT NULL,
    "countryId" TEXT,
    "status" "DocumentStatus" NOT NULL DEFAULT 'TO_RESEARCH',
    "issuedAt" DATE,
    "expiresAt" DATE,
    "referenceEnc" TEXT,
    "referenceLast4" TEXT,
    "notes" TEXT,
    "sourceUrl" TEXT,
    "lastCheckedAt" DATE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TravelDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Checklist" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "kind" "ChecklistKind" NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Checklist_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChecklistItem" (
    "id" TEXT NOT NULL,
    "checklistId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "done" BOOLEAN NOT NULL DEFAULT false,
    "doneById" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ChecklistItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EmergencyContact" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "relation" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "notes" TEXT,

    CONSTRAINT "EmergencyContact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Achievement" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "metric" TEXT NOT NULL,
    "threshold" INTEGER NOT NULL,
    "tier" TEXT NOT NULL,

    CONSTRAINT "Achievement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkspaceAchievement" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "achievementId" TEXT NOT NULL,
    "unlockedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WorkspaceAchievement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Comment" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "authorId" TEXT,
    "body" TEXT NOT NULL,
    "countryId" TEXT,
    "destinationId" TEXT,
    "bucketListItemId" TEXT,
    "journalEntryId" TEXT,
    "itineraryStopId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Comment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Vote" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "countryId" TEXT,
    "destinationId" TEXT,
    "value" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Vote_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CoupleWorkspace_inviteCode_key" ON "CoupleWorkspace"("inviteCode");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_workspaceId_idx" ON "User"("workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "Session_tokenHash_key" ON "Session"("tokenHash");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Continent_code_key" ON "Continent"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Continent_name_key" ON "Continent"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Country_iso3_key" ON "Country"("iso3");

-- CreateIndex
CREATE UNIQUE INDEX "Country_iso2_key" ON "Country"("iso2");

-- CreateIndex
CREATE UNIQUE INDEX "Country_ccn3_key" ON "Country"("ccn3");

-- CreateIndex
CREATE INDEX "Country_continentId_idx" ON "Country"("continentId");

-- CreateIndex
CREATE INDEX "Country_name_idx" ON "Country"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Landmark_countryId_name_key" ON "Landmark"("countryId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Destination_slug_key" ON "Destination"("slug");

-- CreateIndex
CREATE INDEX "Destination_countryId_idx" ON "Destination"("countryId");

-- CreateIndex
CREATE INDEX "Destination_category_idx" ON "Destination"("category");

-- CreateIndex
CREATE INDEX "Experience_category_idx" ON "Experience"("category");

-- CreateIndex
CREATE INDEX "Experience_countryId_idx" ON "Experience"("countryId");

-- CreateIndex
CREATE INDEX "Experience_workspaceId_idx" ON "Experience"("workspaceId");

-- CreateIndex
CREATE INDEX "CountryVisit_workspaceId_status_idx" ON "CountryVisit"("workspaceId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "CountryVisit_workspaceId_countryId_key" ON "CountryVisit"("workspaceId", "countryId");

-- CreateIndex
CREATE INDEX "BucketListItem_workspaceId_status_idx" ON "BucketListItem"("workspaceId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "BucketListItem_workspaceId_experienceId_key" ON "BucketListItem"("workspaceId", "experienceId");

-- CreateIndex
CREATE UNIQUE INDEX "BucketListItem_workspaceId_destinationId_key" ON "BucketListItem"("workspaceId", "destinationId");

-- CreateIndex
CREATE UNIQUE INDEX "Itinerary_workspaceId_yearNumber_key" ON "Itinerary"("workspaceId", "yearNumber");

-- CreateIndex
CREATE INDEX "ItineraryStop_itineraryId_position_idx" ON "ItineraryStop"("itineraryId", "position");

-- CreateIndex
CREATE INDEX "ItineraryStop_countryId_idx" ON "ItineraryStop"("countryId");

-- CreateIndex
CREATE INDEX "ItineraryDay_stopId_idx" ON "ItineraryDay"("stopId");

-- CreateIndex
CREATE INDEX "TravelBooking_workspaceId_departAt_idx" ON "TravelBooking"("workspaceId", "departAt");

-- CreateIndex
CREATE INDEX "Accommodation_workspaceId_checkIn_idx" ON "Accommodation"("workspaceId", "checkIn");

-- CreateIndex
CREATE UNIQUE INDEX "Budget_workspaceId_key" ON "Budget"("workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "BudgetAllocation_budgetId_category_key" ON "BudgetAllocation"("budgetId", "category");

-- CreateIndex
CREATE INDEX "Expense_workspaceId_date_idx" ON "Expense"("workspaceId", "date");

-- CreateIndex
CREATE INDEX "Expense_workspaceId_category_idx" ON "Expense"("workspaceId", "category");

-- CreateIndex
CREATE INDEX "Expense_countryId_idx" ON "Expense"("countryId");

-- CreateIndex
CREATE UNIQUE INDEX "ExchangeRate_workspaceId_currency_key" ON "ExchangeRate"("workspaceId", "currency");

-- CreateIndex
CREATE INDEX "JournalEntry_workspaceId_date_idx" ON "JournalEntry"("workspaceId", "date");

-- CreateIndex
CREATE INDEX "Media_workspaceId_idx" ON "Media"("workspaceId");

-- CreateIndex
CREATE INDEX "Media_journalEntryId_idx" ON "Media"("journalEntryId");

-- CreateIndex
CREATE UNIQUE INDEX "DishLog_workspaceId_name_key" ON "DishLog"("workspaceId", "name");

-- CreateIndex
CREATE INDEX "TravelDocument_workspaceId_type_idx" ON "TravelDocument"("workspaceId", "type");

-- CreateIndex
CREATE INDEX "TravelDocument_workspaceId_expiresAt_idx" ON "TravelDocument"("workspaceId", "expiresAt");

-- CreateIndex
CREATE INDEX "Checklist_workspaceId_idx" ON "Checklist"("workspaceId");

-- CreateIndex
CREATE INDEX "ChecklistItem_checklistId_position_idx" ON "ChecklistItem"("checklistId", "position");

-- CreateIndex
CREATE INDEX "EmergencyContact_workspaceId_idx" ON "EmergencyContact"("workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "Achievement_code_key" ON "Achievement"("code");

-- CreateIndex
CREATE UNIQUE INDEX "WorkspaceAchievement_workspaceId_achievementId_key" ON "WorkspaceAchievement"("workspaceId", "achievementId");

-- CreateIndex
CREATE INDEX "Comment_workspaceId_countryId_idx" ON "Comment"("workspaceId", "countryId");

-- CreateIndex
CREATE INDEX "Comment_workspaceId_destinationId_idx" ON "Comment"("workspaceId", "destinationId");

-- CreateIndex
CREATE UNIQUE INDEX "Vote_userId_countryId_key" ON "Vote"("userId", "countryId");

-- CreateIndex
CREATE UNIQUE INDEX "Vote_userId_destinationId_key" ON "Vote"("userId", "destinationId");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "CoupleWorkspace"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Country" ADD CONSTRAINT "Country_continentId_fkey" FOREIGN KEY ("continentId") REFERENCES "Continent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Landmark" ADD CONSTRAINT "Landmark_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "Country"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Destination" ADD CONSTRAINT "Destination_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "Country"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Destination" ADD CONSTRAINT "Destination_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "CoupleWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Experience" ADD CONSTRAINT "Experience_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "Country"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Experience" ADD CONSTRAINT "Experience_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "CoupleWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CountryVisit" ADD CONSTRAINT "CountryVisit_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "CoupleWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CountryVisit" ADD CONSTRAINT "CountryVisit_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "Country"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BucketListItem" ADD CONSTRAINT "BucketListItem_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "CoupleWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BucketListItem" ADD CONSTRAINT "BucketListItem_experienceId_fkey" FOREIGN KEY ("experienceId") REFERENCES "Experience"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BucketListItem" ADD CONSTRAINT "BucketListItem_destinationId_fkey" FOREIGN KEY ("destinationId") REFERENCES "Destination"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BucketListItem" ADD CONSTRAINT "BucketListItem_addedById_fkey" FOREIGN KEY ("addedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Itinerary" ADD CONSTRAINT "Itinerary_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "CoupleWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItineraryStop" ADD CONSTRAINT "ItineraryStop_itineraryId_fkey" FOREIGN KEY ("itineraryId") REFERENCES "Itinerary"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItineraryStop" ADD CONSTRAINT "ItineraryStop_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "Country"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItineraryDay" ADD CONSTRAINT "ItineraryDay_stopId_fkey" FOREIGN KEY ("stopId") REFERENCES "ItineraryStop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TravelBooking" ADD CONSTRAINT "TravelBooking_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "CoupleWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TravelBooking" ADD CONSTRAINT "TravelBooking_stopId_fkey" FOREIGN KEY ("stopId") REFERENCES "ItineraryStop"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Accommodation" ADD CONSTRAINT "Accommodation_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "CoupleWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Accommodation" ADD CONSTRAINT "Accommodation_stopId_fkey" FOREIGN KEY ("stopId") REFERENCES "ItineraryStop"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Budget" ADD CONSTRAINT "Budget_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "CoupleWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BudgetAllocation" ADD CONSTRAINT "BudgetAllocation_budgetId_fkey" FOREIGN KEY ("budgetId") REFERENCES "Budget"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "CoupleWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "Country"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_paidById_fkey" FOREIGN KEY ("paidById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExchangeRate" ADD CONSTRAINT "ExchangeRate_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "CoupleWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalEntry" ADD CONSTRAINT "JournalEntry_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "CoupleWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalEntry" ADD CONSTRAINT "JournalEntry_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalEntry" ADD CONSTRAINT "JournalEntry_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "Country"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Media" ADD CONSTRAINT "Media_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "CoupleWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Media" ADD CONSTRAINT "Media_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Media" ADD CONSTRAINT "Media_journalEntryId_fkey" FOREIGN KEY ("journalEntryId") REFERENCES "JournalEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Media" ADD CONSTRAINT "Media_countryVisitId_fkey" FOREIGN KEY ("countryVisitId") REFERENCES "CountryVisit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Media" ADD CONSTRAINT "Media_bucketListItemId_fkey" FOREIGN KEY ("bucketListItemId") REFERENCES "BucketListItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DishLog" ADD CONSTRAINT "DishLog_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "CoupleWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DishLog" ADD CONSTRAINT "DishLog_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "Country"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TravelDocument" ADD CONSTRAINT "TravelDocument_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "CoupleWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TravelDocument" ADD CONSTRAINT "TravelDocument_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TravelDocument" ADD CONSTRAINT "TravelDocument_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "Country"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Checklist" ADD CONSTRAINT "Checklist_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "CoupleWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChecklistItem" ADD CONSTRAINT "ChecklistItem_checklistId_fkey" FOREIGN KEY ("checklistId") REFERENCES "Checklist"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChecklistItem" ADD CONSTRAINT "ChecklistItem_doneById_fkey" FOREIGN KEY ("doneById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmergencyContact" ADD CONSTRAINT "EmergencyContact_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "CoupleWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkspaceAchievement" ADD CONSTRAINT "WorkspaceAchievement_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "CoupleWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkspaceAchievement" ADD CONSTRAINT "WorkspaceAchievement_achievementId_fkey" FOREIGN KEY ("achievementId") REFERENCES "Achievement"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "CoupleWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "Country"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_destinationId_fkey" FOREIGN KEY ("destinationId") REFERENCES "Destination"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_bucketListItemId_fkey" FOREIGN KEY ("bucketListItemId") REFERENCES "BucketListItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_journalEntryId_fkey" FOREIGN KEY ("journalEntryId") REFERENCES "JournalEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_itineraryStopId_fkey" FOREIGN KEY ("itineraryStopId") REFERENCES "ItineraryStop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vote" ADD CONSTRAINT "Vote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vote" ADD CONSTRAINT "Vote_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "Country"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vote" ADD CONSTRAINT "Vote_destinationId_fkey" FOREIGN KEY ("destinationId") REFERENCES "Destination"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ───── Hand-written constraints Prisma cannot express ─────
ALTER TABLE "BucketListItem" ADD CONSTRAINT "bucket_exactly_one_target"
  CHECK ((("experienceId" IS NOT NULL)::int + ("destinationId" IS NOT NULL)::int) = 1);
ALTER TABLE "BucketListItem" ADD CONSTRAINT "bucket_completed_has_date"
  CHECK ("status" <> 'COMPLETED' OR "completedAt" IS NOT NULL);
ALTER TABLE "Vote" ADD CONSTRAINT "vote_exactly_one_target"
  CHECK ((("countryId" IS NOT NULL)::int + ("destinationId" IS NOT NULL)::int) = 1);
ALTER TABLE "Vote" ADD CONSTRAINT "vote_value" CHECK ("value" IN (-1, 1));
ALTER TABLE "Itinerary" ADD CONSTRAINT "itinerary_year_range" CHECK ("yearNumber" BETWEEN 1 AND 10);
ALTER TABLE "Itinerary" ADD CONSTRAINT "itinerary_dates" CHECK ("endDate" >= "startDate");
ALTER TABLE "ItineraryStop" ADD CONSTRAINT "stop_dates"
  CHECK ("arrivalDate" IS NULL OR "departureDate" IS NULL OR "departureDate" >= "arrivalDate");
ALTER TABLE "ItineraryStop" ADD CONSTRAINT "stop_country_or_label" CHECK ("countryId" IS NOT NULL OR "label" IS NOT NULL);
ALTER TABLE "Expense" ADD CONSTRAINT "expense_positive" CHECK ("amountMinor" > 0 AND "amountUsdCents" >= 0);
ALTER TABLE "ExchangeRate" ADD CONSTRAINT "rate_positive" CHECK ("perUsd" > 0);
ALTER TABLE "Budget" ADD CONSTRAINT "budget_range" CHECK ("totalMinCents" >= 0 AND "totalMaxCents" >= "totalMinCents");
ALTER TABLE "DishLog" ADD CONSTRAINT "dish_rating" CHECK ("rating" IS NULL OR "rating" BETWEEN 1 AND 5);
ALTER TABLE "CountryVisit" ADD CONSTRAINT "visit_has_date_when_visited"
  CHECK ("status" <> 'VISITED' OR "visitedAt" IS NOT NULL);
