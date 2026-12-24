// create
// const createOrg= async (req:Request, res:Response) => {
//     try{
//         const result=await orgService.createOrg(req.body)
        
//         res.status(201).json({
//             success:true,
//             message:"created rightly",
//             data:resut
//         })

//     }
//     return result;
// }catch(error:any)
// {
//     res.status(400).json({
//             success:false,
//             message:error.message
//         })
// }

// export const OrgController = {
//     createOrg
// }