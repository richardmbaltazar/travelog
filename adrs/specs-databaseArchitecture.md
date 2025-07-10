# Specification documents - Database Architecture
### Created 07/08/2025
This is how each developer, mainly backend, should interact with the database

## Contents
- databaseDocumentSpecs
- Databases Used & Purpose

### databaseDocumentSpecs
see the databaseDocumentSpecs.md for more information on how to interact with
the documents/collections in a database

### Databases Used & Purpose
- mongodb
    - Used for data storage because of its scalability and managability. Also
    used for its integration with popular networks, allowing for easier 
    integration.
- Firebase
    - Used for authentication and possibly for storage. 
    - If used for data storage, please follow the same guidelines listed in
    databaseDocumentSpecs to make sure data storage is consistent across
    databases.
