# Database Document Specifications

## Table of Contents
<<<<<<< HEAD
=======

>>>>>>> origin/main
- Mongodb Structure
- How to format documents
- Best practices
- Planned Collections

### Mongodb Structure (From to to Bottom)
<<<<<<< HEAD
- Cluster (cannot be changed by database admin or developers)
- Node (cannot be changed after initial mongodb instance creation)
- Database (the database that contains data for this project)
- Collection (Allowing us to use the same database to store different type of data, developers can access this via website or code)
- Document (Each document contains bson(extension of json) data that developers can access through website or code)

### Formatting Documents
- Always start with _id field, if not using mongodb for storage.
    - If leaving it blank in mongodb, mongodb will automatically generate it.
- Use descriptive names for each field, e.g. use 'password' instead of 'pw'.
- Use embedding in documents if:
    - The bson to embed will not change after insertion of documents into the
    collection, unless it contains more specific configurations to the entity
    this document describes.
    - If the field is supposed to contain bson object(s) that doesn't need
    its own collections (e.g. very simple orders)
    - The bson to embed does not have reference to another document.
    - Use referencing if the above conditions doesn't satisfy.

### Best Practices
- Make sure it is easy to access the same data in large quantities in the 
future so that maintenance of data is straightforward
=======

- Cluster (cannot be changed by database admin or developers)
- Node (cannot be changed after initial mongodb instance creation)
- Database (the database that contains data for this project)
- Collection (Allowing us to use the same database to store different type of
  data, developers can access this via website or code)
- Document (Each document contains bson(extension of json) data that developers
  can access through website or code)

### Formatting Documents

- Always start with \_id field, if not using mongodb for storage.
  - If leaving it blank in mongodb, mongodb will automatically generate it.
- Use descriptive names for each field, e.g. use 'password' instead of 'pw'.
- Use embedding in documents if:
  - The bson to embed will not change after insertion of documents into the
    collection, unless it contains more specific configurations to the entity
    this document describes.
  - If the field is supposed to contain bson object(s) that doesn't need
    its own collections (e.g. very simple orders)
  - The bson to embed does not have reference to another document.
  - Use referencing if the above conditions doesn't satisfy.

### Best Practices

- Make sure it is easy to access the same data in large quantities in the
  future so that maintenance of data is straightforward
>>>>>>> origin/main

### Planned Collections

## users
<<<<<<< HEAD
Stores all registered user data.
- _id
=======

Stores all registered user data.

- \_id
>>>>>>> origin/main
- name
- email
- profile picture
- preferences
- savedTrips (array of trip ids)

## trips
<<<<<<< HEAD
Stores individual trip plans.
- _id
=======

Stores individual trip plans.

- \_id
>>>>>>> origin/main
- userId
- trip name
- desintations
- start date
- end date
- itinerary

## destinations
<<<<<<< HEAD
Stores detailed info about destinations
- _id
=======

Stores detailed info about destinations

- \_id
>>>>>>> origin/main
- name
- country
- visa requirements
- language
- currency
- recommended places

## places
<<<<<<< HEAD
Stores points of interest for each desintation
- _id
=======

Stores points of interest for each desintation

- \_id
>>>>>>> origin/main
- destination ID
- name
- type (restaurant, attraction, activity)
- address
- description
- images

## documents
<<<<<<< HEAD
Stores visa or document(s) info
- _id
- destination ID
- documentType
- requirements
- image?

### Changes to this document
If changes are necessary to this document, let the database admin know.

### Helpful links
- [Embedding vs Referencing](https://medium.com/@arunangshudas/5-key-differences-embedding-vs-referencing-in-mongodb-0a9bb8dcf43a)
=======

Stores visa or document(s) info

- \_id
- destinationId
- requirements

### Changes to this document

If changes are necessary to this document, let the database admin know.

### Helpful links

- [Embedding vs Referencing](https://medium.com/@arunangshudas/5-key-differences-embedding-vs-referencing-in-mongodb-0a9bb8dcf43a)
>>>>>>> origin/main
