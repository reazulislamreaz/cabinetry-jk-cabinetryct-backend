import mongoose from 'mongoose';
import dotenv from 'dotenv';
import UserModel from '../modules/user/user.model'; // adjust path if needed
import { config } from '../config';
import { CollectionModel } from '../modules/collections/collections.model';

dotenv.config();

const collectionsData = [
  {
    code: 'S8',
    color: 'White Shaker',
    description:
      '<p>J&amp;K Cabinetry’s White Shaker color offers timeless elegance, bringing a classic and versatile touch to any space with its clean lines and bright, inviting finish.</p><ul><li>✔ Shaker Series</li><li>✔ Contemporary Style</li><li>✔ #1 Best Seller</li></ul>',
    images: [
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/052b73d9-d365-4fe2-9d4e-ba3da2c11885.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/9ce8345c-5473-46e8-8027-a796979266ac.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/d8e96e22-6b66-4079-bcd0-4a7930d88562.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/1660e226-d8a9-473d-90f7-bf1eabecda6b.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/17950d78-3bf2-4765-9d8b-6c6e0aa1c8f7.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/8078a70a-1ebc-4cca-94a1-af05b82c32bb.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/025642c7-3c8f-47b3-a49d-7d4ee9bca8dd.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/8c6421c0-3ebf-4d40-8096-cd26b4ca5567.jpg',
    ],
    isDeleted: false,
    mainImage:
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/91c2a3e5-592f-48f8-ae6c-d4ffa5c5077f.jpg',
  },
  {
    code: 'E1',
    color: 'Dove',
    description:
      '<p>1 of 3 different colors for our Economy Series featuring a Solid Plywood Center.</p><ul><li>✔ Transitional Style</li><li>✔ Transitional Style</li><li>✔ #2 Best Seller</li></ul>',
    images: [
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/ecc1cd72-4757-49a0-89bb-7e5d6a6ef97b.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/c534a1cd-f55c-47f9-9364-79a13801646f.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/17d8ace4-d07d-4721-bd1d-a25b2d0eca71.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/684d1881-444c-44c7-b8d8-ab1d4d608d89.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/cb2cc103-5c1b-4eae-a13f-ad5ab241d865.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/e196e2d3-6e25-44e5-b937-419752c1c877.jpg',
    ],
    isDeleted: false,
    mainImage:
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/c9eb1466-dfcf-49e7-892e-b32f7bb7e624.jpg',
  },
  {
    code: 'E2',
    color: 'Charcoal',
    description:
      '<p>Dark color option for our Economy Series featuring a Solid Plywood Center.</p><ul><li>✔ Economy Series (E-Series)</li><li>✔ Transitional Style</li><li>✔ #3 Best Seller</li></ul>',
    images: [
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/fe81761d-cf41-4246-b1a2-503d30c1b272.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/78ec943c-744f-4473-9767-71531bb46716.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/f498078b-a12f-49a5-a426-38a30cb98bab.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/5b6665bf-891f-4d03-93df-5cc8550e08cf.jpg',
    ],
    isDeleted: false,
    mainImage:
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/ab243b73-33bc-45d8-917b-06d31a73c4fb.jpg',
  },
  {
    code: 'E3',
    color: 'Sage',
    description:
      '<p>First non-neutral color of our Economy Series featuring a Solid Plywood Center.</p><ul><li>✔ Economy Series (E-Series)</li><li>✔ Transitional Style</li><li>✔ Brand New Color!</li></ul><p>** SEND US PHOTOS OF COMPLETED JOBS TO BE FEATURED ON THIS PAGE!</p>',
    images: [
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/f4189a01-2efd-4b9c-9bad-78d41dee3bd3.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/5fc270a3-122c-452e-a401-fcd2d76de2f2.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/e78ed5da-a007-48ec-b35f-04506f0b1611.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/b5eeeaca-48ae-43c2-9fb6-d2cbf268742f.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/531b8b9a-5dce-4121-9942-cc22c27cd2ee.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/f77da16e-42f6-48ca-9aa7-f61f2f62766f.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/da616629-77ba-45ea-ac56-c8993c3e8e50.jpeg',
    ],
    isDeleted: false,
    mainImage:
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/b8404567-3e92-4753-8666-39a07107072a.jpg',
  },
  {
    code: 'B5',
    color: 'Pure',
    description:
      '<p>The brightest white you can find.</p><p><br></p><ul><li>✔ B-Series</li><li>✔ Transitional Style</li><li>✔ Brand New Color!</li></ul>',
    images: [
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/23ed9379-3770-41df-9330-9d05978f45eb.png',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/43068da5-cf4e-4fd1-b3e4-484da62266ae.png',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/82faedac-524e-453c-82ab-7e719d34b398.png',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/d85852c3-38c6-4324-8f0e-24083716dce5.png',
    ],
    isDeleted: false,
    mainImage:
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/eabc6601-89a3-4ab2-a118-e35a78b9257f.jpg',
  },
  {
    code: 'B6',
    color: 'Pebble',
    description:
      '<p>A new and unique neutral color option.</p><ul><li>✔ B-Series</li><li>✔ Transitional Style</li><li>✔ Brand New Color!</li></ul><p>** SEND US PHOTOS OF COMPLETED JOBS TO BE FEATURED ON THIS PAGE!</p>',
    images: [
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/2b66e2da-1a46-4975-9990-0c05983bc66e.png',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/9924bd7a-e065-4205-a797-267bfc77c028.png',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/d849f3c6-e544-4039-88aa-603011faab6e.png',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/0baa11ec-dc78-40eb-9859-59253ae2cafc.png',
    ],
    isDeleted: false,
    mainImage:
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/885fa426-0128-41af-b7a9-f384e1143775.jpg',
  },
  {
    code: 'B7',
    color: 'Naval',
    description:
      '<p>J&amp;K Cabinetry’s first true blue color option available now!</p><ul><li>✔ B-Series</li><li>✔ Transitional Style</li><li>✔ Brand New Color!</li></ul><p>** SEND US PHOTOS OF COMPLETED JOBS TO BE FEATURED ON THIS PAGE!</p>',
    images: [
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/9d8aa149-96b2-4b81-9f17-36a41a07d7e7.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/713dc6f0-a96a-4898-8204-f43b25193776.jpg',
    ],
    isDeleted: false,
    mainImage:
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/9b2abc42-f944-47d2-b0de-e2e89c862110.jpg',
  },
  {
    code: 'B8',
    color: 'Butterscotch',
    description:
      '<p>Some individuals favourite candy flavor turned into a new design style.</p><ul><li>✔ B-Series</li><li>✔ Transitional Style</li><li>✔ Perfect For homes that are looking to blend the traditonal feel with a modern twist.</li></ul><p>** SEND US PHOTOS OF COMPLETED JOBS TO BE FEATURED ON THIS PAGE!</p>',
    images: [
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/ccde94ee-10b1-4ff1-a675-c05dadec3cab.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/7c1a2cf0-5408-4df7-89f2-a53562216bf9.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/2d447f51-3c46-453d-9a21-56432c80d4f4.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/2b15b0ee-a6a5-466b-ba3c-fd89740e88b3.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/68aa285b-e9eb-4895-9c53-86efba4fd49e.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/44d68e32-5d47-45ee-a27e-27a2bd7a83e7.jpg',
    ],
    isDeleted: false,
    mainImage:
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/ca9c53be-b3ec-4d01-9b54-6124a428ced7.jpeg',
  },
  {
    code: 'S5',
    color: 'Castle Grey',
    description:
      '<p>J&amp;K Cabinetry’s modern grey color.</p><ul><li>✔ Shaker Series (S-Series)</li><li>✔ Contemporary Style</li><li>✔ #4 Best seller!</li></ul>',
    images: [
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/52a808fe-c31a-46ed-9a23-dbc5b78ffe93.jpg',
    ],
    isDeleted: false,
    mainImage:
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/e9ff6303-c8fd-49e4-a2e5-5ca0522ba715.jpg',
  },
  {
    code: 'S1',
    color: 'Java-Coffee',
    description:
      '<p><strong>1. Door Panel:&nbsp;</strong>3/4″-thick solid wood; full overlay door.</p><p><strong>2. Door Hinge:&nbsp;</strong>6-way adjustable; soft-close metal; hidden Euro-style.</p><p><strong>3. Adjustable Shelf:&nbsp;</strong>3/4”-thick cabinet-grade plywood; clear coat finish on all sides and edges; with metal shelf rests.</p><p><strong>4. Drawer:&nbsp;</strong>5/8”-solid wood on all sides; dovetail construction.</p><p><strong>5. Drawer Glide:&nbsp;</strong>full extension pull-out; soft-close metal; concealed under-mount.</p><p><strong>6. Plywood Box:&nbsp;</strong>1/2” to 5/8”-thick cabinet-grade plywood; clear coat finish on interior sides; matching color finish on exterior sides.</p><p><strong>7. Metal Bracket:&nbsp;</strong>corner bracket reinforcements in base cabinets for maximum stability.</p><p><strong>8. Door Bumper:&nbsp;</strong>promote quiet-closing and reduce slamming for maximum durability.</p><ul><li>✔ Shaker Series (S-Series)</li><li>✔ Contemporary Style</li><li>✔ #4 Best seller!</li></ul>',
    images: [
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/abcfbc9e-6dea-401a-bf53-0313efb64c8c.jpg',
    ],
    isDeleted: false,
    mainImage:
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/e9212406-6f4b-4049-b525-dcf73df8e393.jpg',
  },
  {
    code: 'H9',
    color: 'Pearl-Glazed',
    description:
      '<p>A unique blend of creamy color and&nbsp;<em>glaze</em>&nbsp;that creates a luxurious finish.</p><ul><li>✔ H-Series</li><li>✔ Transitional Style</li><li>✔ Perfect blend of styles</li></ul><p>** SEND US PHOTOS OF COMPLETED JOBS TO BE FEATURED ON THIS PAGE!</p>',
    images: [
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/7306d957-bbdd-429b-83e0-f9be144335a2.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/d8d3ea6b-c753-4a72-adca-b2fe42c80d8a.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/14112dd3-a0fa-4985-9d6f-4c79836e5651.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/32c69cfa-8a8f-4e85-9d43-f5ded0f6dde3.jpg',
    ],
    isDeleted: false,
    mainImage:
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/26371d31-c90d-4cb1-b9eb-26db21af6110.jpg',
  },
  {
    code: 'H8',
    color: 'Hazel',
    description:
      '<p>J&amp;K Cabinetry’s first unique blend of natural wooden color with green elements.</p><p><br></p><ul><li>✔ H-Series</li><li>✔ Transitional Style</li><li>✔ First Green Color Option</li></ul><p><br></p><p>** SEND US PHOTOS OF COMPLETED JOBS TO BE FEATURED ON THIS PAGE!</p>',
    images: [
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/d9b9dca7-5810-4dc2-807b-6f58182093b9.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/e1159680-bb42-4ea2-ac98-1fa1a2d3dcde.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/48f35eb5-3663-4fe7-ac88-f2c2d426f37b.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/9b3f5234-14b9-4b2f-9ad1-4c8115a0210c.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/e3bddabf-a999-4b61-bd2f-2c98642e4413.jpg',
    ],
    isDeleted: false,
    mainImage:
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/6ae2cfea-13a3-478d-8553-022e1c1a35fb.jpg',
  },
  {
    code: 'K3',
    color: 'Greige',
    description:
      '<h2>A unique blend between grey and beige color option.</h2><p><br></p><ul><li><strong>✔ K-Series</strong></li><li><strong>✔ Transitional Style</strong></li><li><strong>✔ Popular color option</strong></li></ul><p><br></p><p><br></p><p><strong>** SEND US PHOTOS OF COMPLETED JOBS TO BE FEATURED ON THIS PAGE!</strong></p>',
    images: [
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/8b06583b-7267-4421-b6c3-764c25adf417.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/16d4cd6a-f634-4c88-ab97-df348f0321ed.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/a501d6f3-ef62-44e0-978a-ab3bbbe4c612.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/95f4d104-2e3e-41f1-aa62-afe13cce0a6e.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/91867ac1-1b9c-425d-902c-ff5cc1cb0b98.jpg',
    ],
    isDeleted: false,
    mainImage:
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/d6dd4869-41a2-43a8-8674-d542586a8ed0.jpg',
  },
  {
    code: 'K8',
    color: 'Espresso',
    description:
      '<h2>Traditional wood color option in transitional style door.</h2><h2><br></h2><ul><li><strong>✔ K-Series</strong></li><li><strong>✔ Transitional Style</strong></li><li><strong>✔ Most Popular Wood Option</strong></li></ul><p><br></p><p><strong>** SEND US PHOTOS OF COMPLETED JOBS TO BE FEATURED ON THIS PAGE!</strong></p>',
    images: [
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/45d56ab4-a934-46d7-9f4c-c68bc73a8e4b.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/fce66de7-d34a-4d98-acdf-cc9a52cd43e5.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/e77adff7-c026-473e-a5e8-04a1a990f549.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/dadce674-cf0a-4aa5-a52c-fe363d6c87e9.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/b692ea0e-c74f-4993-9612-199f0e10803c.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/f3ff5068-5ce9-4d5f-a901-e1068cb2473b.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/0bf278af-4d4e-478d-843d-38fe6b8408d2.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/2436c688-0251-43c8-9e37-bce68436cac2.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/80393988-3865-4288-8f7b-ecfa80832568.jpg',
    ],
    isDeleted: false,
    mainImage:
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/05447d82-52a0-4f18-9cf4-67d89dff5e2d.jpg',
  },
  {
    code: 'J5',
    color: 'Mahogany',
    description:
      '<h2>J&amp;K Cabinetry’s modern grey color.</h2><p><br></p><ul><li><strong>✔ J-Series</strong></li><li><strong>✔ Transitional Style</strong></li><li><strong>✔ Popular Traditional Cabinet</strong></li></ul><p><br></p><p><strong>** SEND US PHOTOS OF COMPLETED JOBS TO BE FEATURED ON THIS PAGE!</strong></p>',
    images: [
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/3440a4ff-1b0e-44ad-a9f5-f365450ee47f.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/a2341e25-310c-4733-9b35-c1781f38a3f0.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/abb769a6-a89a-4400-8884-b0ebbc843fc3.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/70999e9c-846e-4b9e-aaaa-29ce78271eb1.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/f2e4fffb-1943-4cbb-b729-750f21e4fae6.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/31b8dc64-0d10-488a-b5c9-4b82c174cce6.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/aa223654-3c3a-4c55-a683-a6292854733b.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/b17af6f9-01bd-4e6a-81f3-c1c1765a1408.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/1bbfc710-4db0-48f9-8aa7-c9a2acff4b30.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/89501f22-ca8c-4f37-9d98-fbd977da4a64.jpg',
    ],
    isDeleted: false,
    mainImage:
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/c1f5c929-38c0-4470-807c-ea7b6886772b.png',
  },
  {
    code: 'M01',
    color: 'Chocolate-Glazed',
    description:
      '<h2>Perfectly named cabinets.</h2><h2><br></h2><ul><li><strong>✔ M-Series</strong></li><li><strong>✔ Traditional Style</strong></li><li><strong>✔ Deep Brown Color</strong></li></ul><p><strong>** SEND US PHOTOS OF COMPLETED JOBS TO BE FEATURED ON THIS PAGE!</strong></p>',
    images: [
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/3fc2cb80-f30d-4690-a4ae-c23dd507a121.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/b570709b-53e1-4b1a-b5fb-165591a09450.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/245edf20-b1fe-4c58-bdd7-a20e7f7929de.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/ba3cdf8a-d5cd-49b1-a63d-e8e001d16f70.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/f8bd6475-37dd-4a98-9454-d3da70f9811b.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/483a969f-67d5-40bc-9ea8-72688d39626b.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/e71afd4a-cad4-4188-9e3b-7164b4d94189.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/677256da-8113-4c8b-ab96-2b395fc2eec7.jpg',
    ],
    isDeleted: false,
    mainImage:
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/011ab19c-d396-4fc4-bd45-1623e1b08e14.jpg',
  },
  {
    code: 'K10',
    color: 'Mocha-Glazed',
    description:
      '<h2>Just like the drink – perfect blend between light and dark natural wood tones.</h2><h2><br></h2><ul><li><strong>✔ K-Series</strong></li><li><strong>✔ Traditional Style</strong></li><li><strong>✔ Perfect for Traditional Style Homes</strong></li></ul><p><strong>﻿</strong></p><p><strong>** SEND US PHOTOS OF COMPLETED JOBS TO BE FEATURED ON THIS PAGE!</strong></p>',
    images: [
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/6b2e6b9c-8e23-4244-8ad3-f3c64ae4497c.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/beac8e4b-5bbb-4a89-bd2e-6ec51ddd4eb3.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/55b81e4b-00ee-4324-8861-a1816cb2b42a.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/65a00610-7676-4f8f-a4d2-0b04b0fb0b8b.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/7ea65f48-3f70-4bd6-9111-6516372c579e.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/328d6a11-e7a5-4c47-9283-972f22dab6b6.jpg',
    ],
    isDeleted: false,
    mainImage:
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/49672466-901e-4259-ae6a-8803fd5138d2.jpg',
  },
  {
    code: 'A7',
    color: 'Creme Glazed',
    description:
      '<h2>The one and only light color option for our Traditional cabinet styles.</h2><p><br></p><ul><li><strong>✔ A-Series</strong></li><li><strong>✔ Transitional Style</strong></li><li><strong>✔ Premium Color Option</strong></li></ul><p><br></p><p><strong>** SEND US PHOTOS OF COMPLETED JOBS TO BE FEATURED ON THIS PAGE!</strong></p>',
    images: [
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/8227eebd-6cb0-4f87-81a1-6a5c5b7becd0.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/98a33639-06be-482b-9b14-f40df8e3aa4c.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/62b4ad8f-0f50-4648-965f-fc2f1efcaac3.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/f7993917-b159-40e5-a81d-b93f11748488.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/0a6e6b47-da05-49f9-8e29-8ea44d55fbe4.jpg',
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/1813b932-9d62-4e4e-b24d-657cef4ccdc8.jpg',
    ],
    isDeleted: false,
    mainImage:
      'https://jk-cabinetry.s3.us-east-1.amazonaws.com/uploads/collections/42cb3d98-797c-4316-80b7-7ad857c011cb.jpg',
  },
];

const usersData = [
  {
    firstName: 'Super',
    lastName: 'Admin',
    email: 'admin@gmail.com',
    password: '1qazxsw2',
    role: 'admin',
    status: 'verified',
  },
  {
    firstName: 'Vine',
    lastName: 'Super Admin',
    email: 'sales@jkcabinetryct.com',
    password: 'demo@123',
    role: 'super_admin',
    status: 'verified',
  },
];

const connectToDatabase = async () => {
  try {
    const dbUrl = config.database.mongoUrl;
    if (!dbUrl) throw new Error('DATABASE_URL not found!');

    await mongoose.connect(dbUrl);
    console.log('Connected to MongoDB');
  } catch (err) {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  }
};

const seedCollections = async () => {
  try {
    await UserModel.deleteMany({});
    // seed users
    for (const userData of usersData) {
      const user = new UserModel(userData);
      await user.save();
      console.log(`Created user: ${user.email}`);
    }
    console.log(`${usersData.length} users seeded successfully!`);

    // seed collections
    const adminUser = await UserModel.findOne({ role: 'admin' });
    if (!adminUser) {
      throw new Error('Admin user not found');
    }

    await CollectionModel.deleteMany({});

    for (const collectionData of collectionsData) {
      const collection = new CollectionModel({
        ...collectionData,
        createdBy: adminUser._id,
      });
      await collection.save();
      console.log(
        `Created collection: ${collection.code} - ${collection.color}`,
      );
    }

    console.log(`${collectionsData.length} collections seeded successfully!`);
  } catch (err) {
    console.error('Error seeding collections:', err);
  }
};

const seedDatabase = async () => {
  try {
    await connectToDatabase();
    await seedCollections();
    console.log('Collection seeding completed!');
  } catch (err) {
    console.error('Seeder error:', err);
  } finally {
    await mongoose.disconnect();
    console.log('MongoDB disconnected');
  }
};

seedDatabase();
